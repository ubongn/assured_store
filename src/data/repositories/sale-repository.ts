import type { PaymentMethod, Sale, SaleItem, Timestamp, UUID } from '@/domain';

export type NewSaleLine = {
  productId: UUID;
  quantity: number;
  /** Overrides the product's current selling price (discounts). Defaults to it. */
  unitPriceMinor?: number;
};

export type NewSaleInput = {
  lines: NewSaleLine[];
  paymentMethod: PaymentMethod;
  amountPaidMinor: number;
  discountMinor?: number;
  soldById: UUID;
};

/** Sale row + item count — what the history list shows. */
export type SaleSummary = Sale & { itemCount: number };

export type SaleDetail = {
  sale: Sale;
  items: SaleItem[];
};

export type SaleListFilter = {
  from?: Timestamp;
  to?: Timestamp;
  soldBy?: UUID;
};

/**
 * Sales (POS transactions).
 *
 * `create()` MUST run in a single transaction:
 *   insert sale + items → deduct stock → record stock movements.
 * Either everything commits or nothing does.
 */
export interface SaleRepository {
  list(filter?: SaleListFilter): Promise<SaleSummary[]>;
  getDetail(id: UUID): Promise<SaleDetail | null>;
  getByReceiptNumber(receiptNumber: string): Promise<SaleDetail | null>;

  /** Atomic: creates the sale, snapshots items, deducts stock, logs movements. */
  create(input: NewSaleInput): Promise<SaleDetail>;
}
