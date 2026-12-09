import type { MinorAmount, Product, Timestamp, UUID } from '@/domain';

export type DateRange = {
  /** Inclusive start, ISO-8601 UTC. */
  from: Timestamp;
  /** Exclusive end, ISO-8601 UTC. */
  to: Timestamp;
};

export type DashboardSummary = {
  totalRevenueMinor: MinorAmount;
  totalProfitMinor: MinorAmount;
  salesCount: number;
  itemsSold: number;
  /** Products at or below their low-stock threshold. */
  lowStockCount: number;
};

export type DailyRevenue = {
  /** "YYYY-MM-DD" */
  date: string;
  revenueMinor: MinorAmount;
  profitMinor: MinorAmount;
  salesCount: number;
};

export type TopProduct = {
  productId: UUID;
  name: string;
  quantitySold: number;
  revenueMinor: MinorAmount;
  profitMinor: MinorAmount;
};

/**
 * Read-only aggregations for the Reports tab and dashboard cards.
 * Implemented with SQL in v1; served by the API in v2.
 */
export interface ReportRepository {
  getDashboardSummary(range: DateRange): Promise<DashboardSummary>;
  getRevenueByDay(range: DateRange): Promise<DailyRevenue[]>;
  getTopProducts(range: DateRange, limit?: number): Promise<TopProduct[]>;
  getLowStockProducts(): Promise<Product[]>;
}
