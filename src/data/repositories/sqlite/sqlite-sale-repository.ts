import { getDatabase } from '@/data/db/database';
import { ProductRow, SaleItemRow, SaleRow, toSale, toSaleItem } from '@/data/db/rows';
import { newId, now } from '@/data/db/utils';
import type { UUID } from '@/domain';
import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  NewSaleInput,
  SaleDetail as Detail,
  SaleListFilter,
  SaleRepository,
  SaleSummary,
} from '../sale-repository';

const RECEIPT_SEQ_KEY = 'receipt_seq';

export class SqliteSaleRepository implements SaleRepository {
  async list(filter?: SaleListFilter): Promise<SaleSummary[]> {
    const db = await getDatabase();

    const where = ['s.deleted = 0'];
    const params: (string | number)[] = [];

    if (filter?.from) {
      where.push('s.created_at >= ?');
      params.push(filter.from);
    }
    if (filter?.to) {
      where.push('s.created_at < ?');
      params.push(filter.to);
    }
    if (filter?.soldBy) {
      where.push('s.sold_by_id = ?');
      params.push(filter.soldBy);
    }

    const rows = await db.getAllAsync<SaleRow & { item_count: number }>(
      `SELECT s.*,
              (SELECT COUNT(*) FROM sale_items si
                WHERE si.sale_id = s.id AND si.deleted = 0) AS item_count
       FROM sales s
       WHERE ${where.join(' AND ')}
       ORDER BY s.created_at DESC`,
      params,
    );

    return rows.map((row) => ({ ...toSale(row), itemCount: row.item_count }));
  }

  async getDetail(id: UUID): Promise<Detail | null> {
    const db = await getDatabase();

    const saleRow = await db.getFirstAsync<SaleRow>(
      'SELECT * FROM sales WHERE id = ? AND deleted = 0',
      [id],
    );
    if (!saleRow) return null;

    return { sale: toSale(saleRow), items: await this.loadItems(db, id) };
  }

  async getByReceiptNumber(receiptNumber: string): Promise<Detail | null> {
    const db = await getDatabase();

    const saleRow = await db.getFirstAsync<SaleRow>(
      'SELECT * FROM sales WHERE receipt_number = ? AND deleted = 0',
      [receiptNumber],
    );
    if (!saleRow) return null;

    return { sale: toSale(saleRow), items: await this.loadItems(db, saleRow.id) };
  }

  /**
   * Atomic checkout — all or nothing:
   *   receipt number → sale → item snapshots → stock deduction → movements.
   * Any validation failure rolls the whole sale back.
   */
  async create(input: NewSaleInput): Promise<Detail> {
    if (input.lines.length === 0) throw new Error('Cannot create a sale with no items');
    if (input.discountMinor != null && input.discountMinor < 0) {
      throw new Error('Discount cannot be negative');
    }

    // Merge duplicate lines so stock checks see the true total per product.
    const quantities = new Map<UUID, number>();
    const priceOverrides = new Map<UUID, number>();
    for (const line of input.lines) {
      if (line.quantity <= 0) throw new Error('Quantity must be at least 1');
      quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);
      if (line.unitPriceMinor != null) priceOverrides.set(line.productId, line.unitPriceMinor);
    }

    const db = await getDatabase();
    const ts = now();
    const saleId = newId();
    // Holder object: assignments inside the transaction closure stay visible
    // to TypeScript after the call (a plain `let` would be narrowed to null).
    const result: { value: Detail | null } = { value: null };

    await db.withTransactionAsync(async () => {
      // 1. Validate stock and build frozen item snapshots.
      const items: SaleItemRow[] = [];
      let subtotal = 0;

      for (const [productId, quantity] of quantities) {
        const product = await db.getFirstAsync<ProductRow>(
          'SELECT * FROM products WHERE id = ? AND deleted = 0',
          [productId],
        );
        if (!product) throw new Error('A product in this sale no longer exists');
        if (product.quantity < quantity) {
          throw new Error(`Insufficient stock for ${product.name} (available: ${product.quantity})`);
        }

        const unitPrice = priceOverrides.get(productId) ?? product.selling_price_minor;
        if (unitPrice < 0) throw new Error(`Invalid price for ${product.name}`);

        const lineTotal = unitPrice * quantity;
        subtotal += lineTotal;

        items.push({
          id: newId(),
          sale_id: saleId,
          product_id: productId,
          product_name: product.name,
          unit_price_minor: unitPrice,
          cost_price_minor: product.cost_price_minor,
          quantity,
          line_total_minor: lineTotal,
          created_at: ts,
          updated_at: ts,
          synced: 0,
          deleted: 0,
        });
      }

      // 2. Totals + payment validation.
      const discount = input.discountMinor ?? 0;
      if (discount > subtotal) throw new Error('Discount exceeds the subtotal');
      const total = subtotal - discount;
      if (input.amountPaidMinor < total) throw new Error('Amount paid is less than the total due');
      const change = input.amountPaidMinor - total;

      // 3. Persist sale + items.
      const receiptNumber = await this.nextReceiptNumber(db, ts);

      await db.runAsync(
        `INSERT INTO sales (
           id, receipt_number, subtotal_minor, discount_minor, total_minor,
           payment_method, amount_paid_minor, change_minor, sold_by_id,
           created_at, updated_at, synced, deleted
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
        [
          saleId,
          receiptNumber,
          subtotal,
          discount,
          total,
          input.paymentMethod,
          input.amountPaidMinor,
          change,
          input.soldById,
          ts,
          ts,
        ],
      );

      for (const item of items) {
        await db.runAsync(
          `INSERT INTO sale_items (
             id, sale_id, product_id, product_name, unit_price_minor, cost_price_minor,
             quantity, line_total_minor, created_at, updated_at, synced, deleted
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
          [
            item.id,
            item.sale_id,
            item.product_id,
            item.product_name,
            item.unit_price_minor,
            item.cost_price_minor,
            item.quantity,
            item.line_total_minor,
            item.created_at,
            item.updated_at,
          ],
        );

        // 4. Deduct stock (guarded — never below zero) and log the movement.
        const deducted = await db.runAsync(
          'UPDATE products SET quantity = quantity - ?, updated_at = ? WHERE id = ? AND quantity >= ?',
          [item.quantity, ts, item.product_id, item.quantity],
        );
        if (deducted.changes === 0) {
          throw new Error(`Insufficient stock for ${item.product_name}`);
        }

        await db.runAsync(
          `INSERT INTO stock_movements (
             id, product_id, delta, reason, sale_id, user_id, created_at, updated_at, synced, deleted
           ) VALUES (?, ?, ?, 'sale', ?, ?, ?, ?, 0, 0)`,
          [newId(), item.product_id, -item.quantity, saleId, input.soldById, ts, ts],
        );
      }

      const saleRow: SaleRow = {
        id: saleId,
        receipt_number: receiptNumber,
        subtotal_minor: subtotal,
        discount_minor: discount,
        total_minor: total,
        payment_method: input.paymentMethod,
        amount_paid_minor: input.amountPaidMinor,
        change_minor: change,
        sold_by_id: input.soldById,
        created_at: ts,
        updated_at: ts,
        synced: 0,
        deleted: 0,
      };

      result.value = { sale: toSale(saleRow), items: items.map(toSaleItem) };
    });

    if (!result.value) throw new Error('Failed to create sale');
    return result.value;
  }

  private async loadItems(db: SQLiteDatabase, saleId: UUID) {
    const rows = await db.getAllAsync<SaleItemRow>(
      'SELECT * FROM sale_items WHERE sale_id = ? AND deleted = 0 ORDER BY product_name COLLATE NOCASE ASC',
      [saleId],
    );
    return rows.map(toSaleItem);
  }

  /** Settings-backed counter → "AS-000123". Runs inside the sale transaction. */
  private async nextReceiptNumber(db: SQLiteDatabase, ts: string): Promise<string> {
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ?',
      [RECEIPT_SEQ_KEY],
    );

    const current = row ? Number.parseInt(row.value, 10) : 0;
    const next = (Number.isNaN(current) ? 0 : current) + 1;

    if (row) {
      await db.runAsync('UPDATE settings SET value = ?, updated_at = ? WHERE key = ?', [
        String(next),
        ts,
        RECEIPT_SEQ_KEY,
      ]);
    } else {
      await db.runAsync(
        'INSERT INTO settings (key, value, updated_at, synced) VALUES (?, ?, ?, 0)',
        [RECEIPT_SEQ_KEY, String(next), ts],
      );
    }

    return `AS-${String(next).padStart(6, '0')}`;
  }
}
