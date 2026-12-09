/**
 * Domain entities for Assured Store.
 *
 * Pure TypeScript — no React, no SQLite, no network.
 * These types are the contract between the app, the repositories, and (later)
 * the backend API.
 *
 * Sync-ready conventions (v1 → v2 migration):
 *  - IDs are UUIDs (never auto-increment) so records from multiple devices can merge.
 *  - Timestamps are ISO-8601 UTC strings.
 *  - Every record carries `synced` / `deleted` flags for a future sync engine.
 *  - Money is stored in MINOR UNITS (e.g. kobo) as integers — never floats.
 */

/** UUID string, e.g. "3f8a1c2e-…". */
export type UUID = string;

/** ISO-8601 UTC timestamp, e.g. "2026-12-08T14:03:22.000Z". */
export type Timestamp = string;

/** Amount in minor currency units (kobo). 150050 = ₦1,500.50 */
export type MinorAmount = number;

export type Role = 'admin' | 'cashier';

export interface SyncFields {
  /** true once the record has been pushed to the backend (v2). Always false in v1. */
  synced: boolean;
  /** Soft delete flag so deletions can propagate during sync. */
  deleted: boolean;
}

export interface User extends SyncFields {
  id: UUID;
  username: string;
  displayName: string;
  role: Role;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Category extends SyncFields {
  id: UUID;
  name: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Product extends SyncFields {
  id: UUID;
  name: string;
  /** EAN/UPC barcode; null if the product has none. */
  barcode: string | null;
  categoryId: UUID | null;
  costPriceMinor: MinorAmount;
  sellingPriceMinor: MinorAmount;
  /** Current stock on hand. */
  quantity: number;
  /** Alert when quantity drops to or below this. */
  lowStockThreshold: number;
  /** Unit of measure label, e.g. "pcs", "kg", "carton". */
  unit: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'other';

export interface Sale extends SyncFields {
  id: UUID;
  /** Human-readable receipt number, e.g. "AS-000123". */
  receiptNumber: string;
  subtotalMinor: MinorAmount;
  discountMinor: MinorAmount;
  totalMinor: MinorAmount;
  paymentMethod: PaymentMethod;
  /** What the customer handed over. */
  amountPaidMinor: MinorAmount;
  /** amountPaid − total (0 if not overpaid). */
  changeMinor: MinorAmount;
  /** User who processed the sale. */
  soldById: UUID;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SaleItem extends SyncFields {
  id: UUID;
  saleId: UUID;
  productId: UUID;
  /** Snapshots below are frozen at sale time so history survives product edits. */
  productName: string;
  unitPriceMinor: MinorAmount;
  costPriceMinor: MinorAmount;
  quantity: number;
  lineTotalMinor: MinorAmount;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type StockMovementReason = 'sale' | 'restock' | 'adjustment' | 'return';

/** Audit trail of every quantity change — powers reports and explains stock. */
export interface StockMovement extends SyncFields {
  id: UUID;
  productId: UUID;
  /** Positive = stock in, negative = stock out. */
  delta: number;
  reason: StockMovementReason;
  saleId: UUID | null;
  userId: UUID;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
