import { getDatabase } from '@/data/db/database';
import { ProductRow, toProduct } from '@/data/db/rows';
import type { Product } from '@/domain';

import type {
  DashboardSummary,
  DailyRevenue,
  DateRange,
  ReportRepository,
  TopProduct,
} from '../report-repository';

export class SqliteReportRepository implements ReportRepository {
  async getDashboardSummary(range: DateRange): Promise<DashboardSummary> {
    const db = await getDatabase();

    // Two queries on purpose: joining sales×items would multiply sale totals.
    const sales = await db.getFirstAsync<{
      revenue: number;
      sales_count: number;
    }>(
      `SELECT COALESCE(SUM(total_minor), 0) AS revenue, COUNT(*) AS sales_count
       FROM sales
       WHERE deleted = 0 AND created_at >= ? AND created_at < ?`,
      [range.from, range.to],
    );

    const items = await db.getFirstAsync<{ items_sold: number; cogs: number }>(
      `SELECT COALESCE(SUM(si.quantity), 0) AS items_sold,
              COALESCE(SUM(si.cost_price_minor * si.quantity), 0) AS cogs
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE si.deleted = 0 AND s.deleted = 0
         AND s.created_at >= ? AND s.created_at < ?`,
      [range.from, range.to],
    );

    const lowStock = await db.getFirstAsync<{ c: number }>(
      'SELECT COUNT(*) AS c FROM products WHERE deleted = 0 AND quantity <= low_stock_threshold',
    );

    const revenue = sales?.revenue ?? 0;
    const cogs = items?.cogs ?? 0;

    return {
      totalRevenueMinor: revenue,
      // Profit = what came in − what the goods cost (discounts already excluded from revenue).
      totalProfitMinor: revenue - cogs,
      salesCount: sales?.sales_count ?? 0,
      itemsSold: items?.items_sold ?? 0,
      lowStockCount: lowStock?.c ?? 0,
    };
  }

  async getRevenueByDay(range: DateRange): Promise<DailyRevenue[]> {
    const db = await getDatabase();

    const rows = await db.getAllAsync<{
      date: string;
      revenue_minor: number;
      cogs_minor: number;
      sales_count: number;
    }>(
      `SELECT date,
              SUM(revenue_minor) AS revenue_minor,
              SUM(cogs_minor) AS cogs_minor,
              COUNT(*) AS sales_count
       FROM (
         SELECT substr(created_at, 1, 10) AS date,
                total_minor AS revenue_minor,
                (SELECT COALESCE(SUM(si.cost_price_minor * si.quantity), 0)
                   FROM sale_items si
                  WHERE si.sale_id = sales.id AND si.deleted = 0) AS cogs_minor
         FROM sales
         WHERE deleted = 0 AND created_at >= ? AND created_at < ?
       )
       GROUP BY date
       ORDER BY date ASC`,
      [range.from, range.to],
    );

    return rows.map((row) => ({
      date: row.date,
      revenueMinor: row.revenue_minor,
      profitMinor: row.revenue_minor - row.cogs_minor,
      salesCount: row.sales_count,
    }));
  }

  async getTopProducts(range: DateRange, limit = 5): Promise<TopProduct[]> {
    const db = await getDatabase();

    // Profit here is line-level (discount not allocated to items).
    const rows = await db.getAllAsync<{
      product_id: string;
      name: string;
      quantity_sold: number;
      revenue_minor: number;
      profit_minor: number;
    }>(
      `SELECT si.product_id AS product_id,
              MAX(si.product_name) AS name,
              SUM(si.quantity) AS quantity_sold,
              SUM(si.line_total_minor) AS revenue_minor,
              SUM((si.unit_price_minor - si.cost_price_minor) * si.quantity) AS profit_minor
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE si.deleted = 0 AND s.deleted = 0
         AND s.created_at >= ? AND s.created_at < ?
       GROUP BY si.product_id
       ORDER BY quantity_sold DESC, revenue_minor DESC
       LIMIT ?`,
      [range.from, range.to, limit],
    );

    return rows.map((row) => ({
      productId: row.product_id,
      name: row.name,
      quantitySold: row.quantity_sold,
      revenueMinor: row.revenue_minor,
      profitMinor: row.profit_minor,
    }));
  }

  async getLowStockProducts(): Promise<Product[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProductRow>(
      `SELECT * FROM products
       WHERE deleted = 0 AND quantity <= low_stock_threshold
       ORDER BY quantity ASC, name COLLATE NOCASE ASC`,
    );
    return rows.map(toProduct);
  }
}
