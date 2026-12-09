import { getRepositories } from '@/data';
import { getDatabase } from '@/data/db/database';
import type { PaymentMethod, UUID } from '@/domain';

/**
 * Demo data loader (development/testing aid).
 *
 * Creates a realistic Nigerian mini-mart catalogue plus a week of sales
 * history, so POS, Reports and receipts can be evaluated without manually
 * entering dozens of products.
 *
 * Everything goes through the normal repositories — no shortcuts around the
 * sale transaction — with one exception: sale timestamps are backdated after
 * the fact so the revenue chart shows a full week instead of one bar.
 */

export type SeedResult = {
  categoriesCreated: number;
  productsCreated: number;
  salesCreated: number;
  salesSkipped: boolean;
};

const naira = (major: number): number => Math.round(major * 100);

type DemoProduct = {
  name: string;
  barcode: string;
  category: string;
  costMajor: number;
  sellingMajor: number;
  quantity: number;
  threshold: number;
  unit: string;
};

const CATEGORIES = ['Beverages', 'Groceries', 'Snacks', 'Household'];

const PRODUCTS: DemoProduct[] = [
  // Beverages
  { name: 'Bigi Cola 50cl', barcode: '5000000000017', category: 'Beverages',
    costMajor: 250, sellingMajor: 350, quantity: 48, threshold: 12, unit: 'pcs' },
  { name: 'Fanta Orange 50cl', barcode: '5000000000024', category: 'Beverages',
    costMajor: 250, sellingMajor: 350, quantity: 36, threshold: 12, unit: 'pcs' },
  { name: 'Eva Water 75cl', barcode: '5000000000031', category: 'Beverages',
    costMajor: 150, sellingMajor: 250, quantity: 60, threshold: 15, unit: 'pcs' },
  { name: 'Maltina 33cl', barcode: '5000000000048', category: 'Beverages',
    costMajor: 400, sellingMajor: 550, quantity: 24, threshold: 8, unit: 'pcs' },
  // Groceries
  { name: 'Indomie Instant Noodles 70g', barcode: '5000000000055', category: 'Groceries',
    costMajor: 120, sellingMajor: 170, quantity: 120, threshold: 30, unit: 'pcs' },
  { name: 'Golden Morn Cereal 500g', barcode: '5000000000062', category: 'Groceries',
    costMajor: 1450, sellingMajor: 1850, quantity: 20, threshold: 6, unit: 'pcs' },
  { name: 'Maggi Star Cube x10', barcode: '5000000000079', category: 'Groceries',
    costMajor: 220, sellingMajor: 280, quantity: 40, threshold: 10, unit: 'packs' },
  { name: 'Mama Gold Rice 1kg', barcode: '5000000000086', category: 'Groceries',
    costMajor: 1700, sellingMajor: 2150, quantity: 15, threshold: 5, unit: 'bags' },
  // Snacks
  { name: 'Big Bite Biscuit', barcode: '5000000000093', category: 'Snacks',
    costMajor: 80, sellingMajor: 120, quantity: 72, threshold: 20, unit: 'pcs' },
  { name: 'Kuli Kuli 100g', barcode: '5000000000109', category: 'Snacks',
    costMajor: 150, sellingMajor: 200, quantity: 30, threshold: 8, unit: 'pcs' },
  // Household
  { name: 'Dettol Antiseptic 250ml', barcode: '5000000000116', category: 'Household',
    costMajor: 850, sellingMajor: 1100, quantity: 18, threshold: 6, unit: 'bottles' },
  { name: 'Bic Bar Soap 200g', barcode: '5000000000123', category: 'Household',
    costMajor: 320, sellingMajor: 420, quantity: 25, threshold: 8, unit: 'pcs' },
  // Deliberately low stock — shows the low-stock alert.
  { name: 'Peak Milk Sachet 85g', barcode: '5000000000130', category: 'Groceries',
    costMajor: 420, sellingMajor: 550, quantity: 5, threshold: 10, unit: 'sachets' },
  // Deliberately out of stock — shows the disabled state in POS.
  { name: 'Hollandia Yoghurt 50cl', barcode: '5000000000147', category: 'Beverages',
    costMajor: 480, sellingMajor: 650, quantity: 0, threshold: 6, unit: 'pcs' },
];

type DemoSaleSpec = {
  daysAgo: number;
  hour: number;
  minute: number;
  /** [product name, quantity] */
  lines: [string, number][];
  method: PaymentMethod;
  /** Major-unit discount (₦) — only applied when > 0. */
  discountMajor?: number;
};

/** Ordered oldest → newest so receipt numbers ascend with the dates. */
const SALES: DemoSaleSpec[] = [
  { daysAgo: 6, hour: 10, minute: 20, method: 'cash',
    lines: [['Indomie Instant Noodles 70g', 4], ['Bigi Cola 50cl', 2]] },
  { daysAgo: 6, hour: 16, minute: 45, method: 'cash',
    lines: [['Golden Morn Cereal 500g', 1], ['Eva Water 75cl', 3]] },
  { daysAgo: 5, hour: 9, minute: 15, method: 'cash',
    lines: [['Maggi Star Cube x10', 2], ['Big Bite Biscuit', 3]] },
  { daysAgo: 4, hour: 11, minute: 30, method: 'transfer',
    lines: [['Mama Gold Rice 1kg', 1], ['Dettol Antiseptic 250ml', 1]] },
  { daysAgo: 4, hour: 15, minute: 10, method: 'cash', discountMajor: 50,
    lines: [['Bigi Cola 50cl', 6], ['Fanta Orange 50cl', 4]] },
  { daysAgo: 3, hour: 12, minute: 5, method: 'cash',
    lines: [['Indomie Instant Noodles 70g', 6], ['Kuli Kuli 100g', 2]] },
  { daysAgo: 2, hour: 10, minute: 0, method: 'card',
    lines: [['Maltina 33cl', 2], ['Big Bite Biscuit', 4]] },
  { daysAgo: 2, hour: 13, minute: 40, method: 'cash',
    lines: [['Eva Water 75cl', 6], ['Bigi Cola 50cl', 3]] },
  { daysAgo: 2, hour: 17, minute: 20, method: 'cash',
    lines: [['Indomie Instant Noodles 70g', 3], ['Maggi Star Cube x10', 1]] },
  { daysAgo: 1, hour: 9, minute: 50, method: 'transfer',
    lines: [['Golden Morn Cereal 500g', 2], ['Dettol Antiseptic 250ml', 1]] },
  { daysAgo: 1, hour: 14, minute: 15, method: 'cash',
    lines: [['Fanta Orange 50cl', 5], ['Big Bite Biscuit', 2]] },
  { daysAgo: 0, hour: 8, minute: 30, method: 'cash',
    lines: [['Indomie Instant Noodles 70g', 5], ['Eva Water 75cl', 4]] },
  { daysAgo: 0, hour: 11, minute: 10, method: 'card',
    lines: [['Mama Gold Rice 1kg', 2], ['Maltina 33cl', 3]] },
  { daysAgo: 0, hour: 13, minute: 55, method: 'cash',
    lines: [['Bigi Cola 50cl', 4], ['Maggi Star Cube x10', 2], ['Kuli Kuli 100g', 1]] },
];

/** ISO timestamp for `daysAgo` days back at the given wall-clock time. */
function isoAt(daysAgo: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export async function loadDemoData(userId: UUID): Promise<SeedResult> {
  const repos = getRepositories();
  console.log('[assured] seed: started');

  // 1. Categories (skip names that already exist).
  const existingCategories = await repos.products.listCategories();
  const categoryIds = new Map<string, UUID>();
  for (const category of existingCategories) {
    categoryIds.set(category.name.toLowerCase(), category.id);
  }

  let categoriesCreated = 0;
  for (const name of CATEGORIES) {
    if (categoryIds.has(name.toLowerCase())) continue;
    const created = await repos.products.createCategory(name);
    categoryIds.set(created.name.toLowerCase(), created.id);
    categoriesCreated += 1;
  }

  // 2. Products (skip barcodes already in the catalogue).
  let productsCreated = 0;
  for (const product of PRODUCTS) {
    const existing = await repos.products.getByBarcode(product.barcode);
    if (existing) continue;

    await repos.products.create({
      name: product.name,
      barcode: product.barcode,
      categoryId: categoryIds.get(product.category.toLowerCase()) ?? null,
      costPriceMinor: naira(product.costMajor),
      sellingPriceMinor: naira(product.sellingMajor),
      quantity: product.quantity,
      lowStockThreshold: product.threshold,
      unit: product.unit,
    });
    productsCreated += 1;
  }

  // 3. Sales history — only when there is none yet, so we never pollute
  //    real transactions with demo data.
  const existingSales = await repos.sales.list();
  console.log(
    `[assured] seed: categories +${categoriesCreated}, products +${productsCreated}, existing sales=${existingSales.length}`,
  );
  if (existingSales.length > 0) {
    return { categoriesCreated, productsCreated, salesCreated: 0, salesSkipped: true };
  }

  const prices = new Map<string, number>();
  for (const product of PRODUCTS) {
    prices.set(product.name, naira(product.sellingMajor));
  }

  // Resolve product ids from the live catalogue (entries may have been
  // skipped above if their barcode already existed).
  const catalogue = await repos.products.list();
  const idByName = new Map(catalogue.map((p) => [p.name, p.id]));

  let salesCreated = 0;
  for (const spec of SALES) {
    const lines = spec.lines.map(([name, quantity]) => {
      const unitPriceMinor = prices.get(name);
      const productId = idByName.get(name);
      if (unitPriceMinor == null) throw new Error(`Unknown demo product: ${name}`);
      if (!productId) throw new Error(`Demo product missing from catalogue: ${name}`);
      return { productId, quantity, unitPriceMinor };
    });

    const subtotal = lines.reduce(
      (sum, line) => sum + line.unitPriceMinor * line.quantity,
      0,
    );
    const discountMinor = naira(spec.discountMajor ?? 0);
    const total = Math.max(0, subtotal - discountMinor);

    // Cash gets a realistic rounded-up tender; card/transfer pays exactly.
    const paid =
      spec.method === 'cash'
        ? Math.max(total, Math.ceil(total / 10000) * 10000)
        : total;

    const detail = await repos.sales.create({
      lines: lines.map(({ productId, quantity, unitPriceMinor }) => ({
        productId,
        quantity,
        unitPriceMinor,
      })),
      paymentMethod: spec.method,
      amountPaidMinor: paid,
      discountMinor,
      soldById: userId,
    });

    // Backdate so the revenue chart spans the whole week.
    const ts = isoAt(spec.daysAgo, spec.hour, spec.minute);
    await backdateSale(detail.sale.id, ts);

    salesCreated += 1;
  }

  console.log(`[assured] seed: created ${salesCreated} backdated sales`);
  return { categoriesCreated, productsCreated, salesCreated, salesSkipped: false };
}

/** Rewrites the timestamps of a demo sale (sale + items + movements). */
async function backdateSale(saleId: UUID, ts: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE sales SET created_at = ?, updated_at = ? WHERE id = ?', [
    ts,
    ts,
    saleId,
  ]);
  await db.runAsync(
    'UPDATE sale_items SET created_at = ?, updated_at = ? WHERE sale_id = ?',
    [ts, ts, saleId],
  );
  await db.runAsync(
    'UPDATE stock_movements SET created_at = ?, updated_at = ? WHERE sale_id = ?',
    [ts, ts, saleId],
  );
}
