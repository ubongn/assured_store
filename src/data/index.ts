import type { Repositories } from './repositories';
import { SqliteReportRepository } from './repositories/sqlite/sqlite-report-repository';
import { SqliteSaleRepository } from './repositories/sqlite/sqlite-sale-repository';
import { SqliteProductRepository } from './repositories/sqlite/sqlite-product-repository';
import { SqliteAuthRepository, SqliteUserRepository } from './repositories/sqlite/sqlite-user-repository';

/**
 * Composition root for the data layer.
 *
 * v1 wires SQLite implementations. When the backend arrives (v2), swap the
 * classes below for API-backed ones — nothing else in the app changes.
 */
let instance: Repositories | null = null;

export function getRepositories(): Repositories {
  if (!instance) {
    instance = {
      products: new SqliteProductRepository(),
      sales: new SqliteSaleRepository(),
      users: new SqliteUserRepository(),
      auth: new SqliteAuthRepository(),
      reports: new SqliteReportRepository(),
    };
  }
  return instance;
}

export type { Repositories };
export * from './repositories';
