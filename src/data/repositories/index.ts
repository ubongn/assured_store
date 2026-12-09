import type { ProductRepository } from './product-repository';
import type { SaleRepository } from './sale-repository';
import type { ReportRepository } from './report-repository';
import type { AuthRepository, UserRepository } from './user-repository';

/**
 * The data-access contract of the app.
 *
 * v1 wires these interfaces to SQLite implementations; when the backend +
 * web dashboard arrive (v2), we provide API-backed implementations instead.
 * Screens and services depend on these interfaces ONLY.
 */
export interface Repositories {
  products: ProductRepository;
  sales: SaleRepository;
  users: UserRepository;
  auth: AuthRepository;
  reports: ReportRepository;
}

export * from './product-repository';
export * from './sale-repository';
export * from './user-repository';
export * from './report-repository';
