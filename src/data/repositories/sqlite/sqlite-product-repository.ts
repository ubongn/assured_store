import { getDatabase } from '@/data/db/database';
import { CategoryRow, ProductRow, toCategory, toProduct } from '@/data/db/rows';
import { newId, now } from '@/data/db/utils';
import type { Category, Product, UUID } from '@/domain';

import type {
  NewProduct,
  ProductListFilter,
  ProductPatch,
  ProductRepository,
  StockAdjustment,
} from '../product-repository';

export class SqliteProductRepository implements ProductRepository {
  async list(filter?: ProductListFilter): Promise<Product[]> {
    const db = await getDatabase();

    const where = ['deleted = 0'];
    const params: (string | number)[] = [];

    if (filter?.search) {
      where.push('(name LIKE ? OR barcode LIKE ?)');
      const like = `%${filter.search}%`;
      params.push(like, like);
    }
    if (filter?.categoryId) {
      where.push('category_id = ?');
      params.push(filter.categoryId);
    }
    if (filter?.lowStockOnly) {
      where.push('quantity <= low_stock_threshold');
    }

    const rows = await db.getAllAsync<ProductRow>(
      `SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY name COLLATE NOCASE ASC`,
      params,
    );
    return rows.map(toProduct);
  }

  async getById(id: UUID): Promise<Product | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ProductRow>(
      'SELECT * FROM products WHERE id = ? AND deleted = 0',
      [id],
    );
    return row ? toProduct(row) : null;
  }

  async getByBarcode(barcode: string): Promise<Product | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ProductRow>(
      'SELECT * FROM products WHERE barcode = ? AND deleted = 0',
      [barcode],
    );
    return row ? toProduct(row) : null;
  }

  async create(data: NewProduct): Promise<Product> {
    const db = await getDatabase();
    const id = newId();
    const ts = now();

    // Barcode is UNIQUE; NULLs are allowed (products without a barcode).
    await db.runAsync(
      `INSERT INTO products (
         id, name, barcode, category_id, cost_price_minor, selling_price_minor,
         quantity, low_stock_threshold, unit, created_at, updated_at, synced, deleted
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
      [
        id,
        data.name,
        data.barcode,
        data.categoryId,
        data.costPriceMinor,
        data.sellingPriceMinor,
        data.quantity,
        data.lowStockThreshold,
        data.unit,
        ts,
        ts,
      ],
    );

    const created = await this.getById(id);
    if (!created) throw new Error('Failed to create product');
    return created;
  }

  async update(id: UUID, patch: ProductPatch): Promise<Product> {
    const db = await getDatabase();
    const existing = await this.getById(id);
    if (!existing) throw new Error('Product not found');

    const merged = { ...existing, ...patch };
    const ts = now();

    await db.runAsync(
      `UPDATE products SET
         name = ?, barcode = ?, category_id = ?, cost_price_minor = ?,
         selling_price_minor = ?, low_stock_threshold = ?, unit = ?, updated_at = ?
       WHERE id = ?`,
      [
        merged.name,
        merged.barcode,
        merged.categoryId,
        merged.costPriceMinor,
        merged.sellingPriceMinor,
        merged.lowStockThreshold,
        merged.unit,
        ts,
        id,
      ],
    );

    const updated = await this.getById(id);
    if (!updated) throw new Error('Failed to update product');
    return updated;
  }

  async delete(id: UUID): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE products SET deleted = 1, updated_at = ? WHERE id = ?', [
      now(),
      id,
    ]);
  }

  async adjustStock(input: StockAdjustment): Promise<Product> {
    const db = await getDatabase();
    const ts = now();
    // Holder object so the value assigned inside the closure is visible below.
    const result: { value: Product | null } = { value: null };

    await db.withTransactionAsync(async () => {
      const row = await db.getFirstAsync<ProductRow>(
        'SELECT * FROM products WHERE id = ? AND deleted = 0',
        [input.productId],
      );
      if (!row) throw new Error('Product not found');

      const nextQuantity = row.quantity + input.delta;
      if (nextQuantity < 0) {
        throw new Error(`Insufficient stock (available: ${row.quantity})`);
      }

      const updateResult = await db.runAsync(
        'UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?',
        [nextQuantity, ts, input.productId],
      );
      if (updateResult.changes === 0) throw new Error('Failed to update stock');

      await db.runAsync(
        `INSERT INTO stock_movements (
           id, product_id, delta, reason, sale_id, user_id, created_at, updated_at, synced, deleted
         ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, 0, 0)`,
        [newId(), input.productId, input.delta, input.reason, input.userId, ts, ts],
      );

      result.value = toProduct({ ...row, quantity: nextQuantity, updated_at: ts });
    });

    if (!result.value) throw new Error('Failed to adjust stock');
    return result.value;
  }

  async listCategories(): Promise<Category[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<CategoryRow>(
      'SELECT * FROM categories WHERE deleted = 0 ORDER BY name COLLATE NOCASE ASC',
    );
    return rows.map(toCategory);
  }

  async createCategory(name: string): Promise<Category> {
    const db = await getDatabase();
    const id = newId();
    const ts = now();

    await db.runAsync(
      'INSERT INTO categories (id, name, created_at, updated_at, synced, deleted) VALUES (?, ?, ?, ?, 0, 0)',
      [id, name.trim(), ts, ts],
    );

    const row = await db.getFirstAsync<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]);
    if (!row) throw new Error('Failed to create category');
    return toCategory(row);
  }

  async deleteCategory(id: UUID): Promise<void> {
    const db = await getDatabase();

    await db.withTransactionAsync(async () => {
      const ts = now();
      await db.runAsync('UPDATE categories SET deleted = 1, updated_at = ? WHERE id = ?', [
        ts,
        id,
      ]);
      // Keep products valid: detach them from the deleted category.
      await db.runAsync(
        'UPDATE products SET category_id = NULL, updated_at = ? WHERE category_id = ?',
        [ts, id],
      );
    });
  }
}
