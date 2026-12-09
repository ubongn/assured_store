/**
 * SQLite row shapes (snake_case) → domain entities (camelCase).
 * Keep all column knowledge in this file and the repositories.
 */

import type {
  Category,
  PaymentMethod,
  Product,
  Role,
  Sale,
  SaleItem,
  StockMovement,
  StockMovementReason,
  User,
} from '@/domain';
import { fromDbBool } from './utils';

export interface UserRow {
  id: string;
  username: string;
  display_name: string;
  role: string;
  created_at: string;
  updated_at: string;
  synced: number;
  deleted: number;
}

export function toUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role as Role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    synced: fromDbBool(row.synced),
    deleted: fromDbBool(row.deleted),
  };
}

export interface CategoryRow {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  synced: number;
  deleted: number;
}

export function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    synced: fromDbBool(row.synced),
    deleted: fromDbBool(row.deleted),
  };
}

export interface ProductRow {
  id: string;
  name: string;
  barcode: string | null;
  category_id: string | null;
  cost_price_minor: number;
  selling_price_minor: number;
  quantity: number;
  low_stock_threshold: number;
  unit: string;
  created_at: string;
  updated_at: string;
  synced: number;
  deleted: number;
}

export function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    barcode: row.barcode,
    categoryId: row.category_id,
    costPriceMinor: row.cost_price_minor,
    sellingPriceMinor: row.selling_price_minor,
    quantity: row.quantity,
    lowStockThreshold: row.low_stock_threshold,
    unit: row.unit,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    synced: fromDbBool(row.synced),
    deleted: fromDbBool(row.deleted),
  };
}

export interface SaleRow {
  id: string;
  receipt_number: string;
  subtotal_minor: number;
  discount_minor: number;
  total_minor: number;
  payment_method: string;
  amount_paid_minor: number;
  change_minor: number;
  sold_by_id: string;
  created_at: string;
  updated_at: string;
  synced: number;
  deleted: number;
}

export function toSale(row: SaleRow): Sale {
  return {
    id: row.id,
    receiptNumber: row.receipt_number,
    subtotalMinor: row.subtotal_minor,
    discountMinor: row.discount_minor,
    totalMinor: row.total_minor,
    paymentMethod: row.payment_method as PaymentMethod,
    amountPaidMinor: row.amount_paid_minor,
    changeMinor: row.change_minor,
    soldById: row.sold_by_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    synced: fromDbBool(row.synced),
    deleted: fromDbBool(row.deleted),
  };
}

export interface SaleItemRow {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  unit_price_minor: number;
  cost_price_minor: number;
  quantity: number;
  line_total_minor: number;
  created_at: string;
  updated_at: string;
  synced: number;
  deleted: number;
}

export function toSaleItem(row: SaleItemRow): SaleItem {
  return {
    id: row.id,
    saleId: row.sale_id,
    productId: row.product_id,
    productName: row.product_name,
    unitPriceMinor: row.unit_price_minor,
    costPriceMinor: row.cost_price_minor,
    quantity: row.quantity,
    lineTotalMinor: row.line_total_minor,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    synced: fromDbBool(row.synced),
    deleted: fromDbBool(row.deleted),
  };
}

export interface StockMovementRow {
  id: string;
  product_id: string;
  delta: number;
  reason: string;
  sale_id: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
  synced: number;
  deleted: number;
}

export function toStockMovement(row: StockMovementRow): StockMovement {
  return {
    id: row.id,
    productId: row.product_id,
    delta: row.delta,
    reason: row.reason as StockMovementReason,
    saleId: row.sale_id,
    userId: row.user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    synced: fromDbBool(row.synced),
    deleted: fromDbBool(row.deleted),
  };
}
