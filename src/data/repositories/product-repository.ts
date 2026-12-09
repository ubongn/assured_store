import type { Category, Product, UUID } from '@/domain';

export type ProductListFilter = {
  /** Case-insensitive match on name or barcode. */
  search?: string;
  categoryId?: UUID;
  /** Only products at or below their low-stock threshold. */
  lowStockOnly?: boolean;
};

export type NewProduct = {
  name: string;
  barcode: string | null;
  categoryId: UUID | null;
  costPriceMinor: number;
  sellingPriceMinor: number;
  quantity: number;
  lowStockThreshold: number;
  unit: string;
};

/**
 * Quantity is intentionally NOT editable here — stock changes must go through
 * `adjustStock()` so every change is recorded as a StockMovement.
 */
export type ProductPatch = Partial<Omit<NewProduct, 'quantity'>>;

export type StockAdjustment = {
  productId: UUID;
  /** Positive = stock in, negative = stock out. */
  delta: number;
  reason: 'restock' | 'adjustment' | 'return';
  userId: UUID;
};

/**
 * Product catalog + stock.
 * v1: SQLite. v2: implement against the backend API — screens don't change.
 */
export interface ProductRepository {
  list(filter?: ProductListFilter): Promise<Product[]>;
  getById(id: UUID): Promise<Product | null>;
  getByBarcode(barcode: string): Promise<Product | null>;

  create(data: NewProduct): Promise<Product>;
  update(id: UUID, patch: ProductPatch): Promise<Product>;
  /** Soft delete — historical sales keep their snapshots. */
  delete(id: UUID): Promise<void>;

  /** Applies a stock delta and records a StockMovement (restock/adjustment/return). */
  adjustStock(input: StockAdjustment): Promise<Product>;

  listCategories(): Promise<Category[]>;
  createCategory(name: string): Promise<Category>;
  deleteCategory(id: UUID): Promise<void>;
}
