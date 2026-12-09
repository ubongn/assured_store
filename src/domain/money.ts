/**
 * Money helpers — ALL amounts in the app are minor units (kobo) integers.
 *
 *   150050 minor units  =  ₦1,500.50
 *
 * Rationale: floats accumulate rounding errors in totals and profit math,
 * and integer money syncs cleanly to a backend later.
 */

import type { MinorAmount } from './types';

export const MINOR_PER_MAJOR = 100;

/** ₦1,500.50 → 150050. Rounds to the nearest minor unit. */
export function toMinor(amount: number): MinorAmount {
  return Math.round(amount * MINOR_PER_MAJOR);
}

/** 150050 → 1500.5 */
export function toMajor(minor: MinorAmount): number {
  return minor / MINOR_PER_MAJOR;
}

/** Sum of line totals. */
export function sumMinor(amounts: MinorAmount[]): MinorAmount {
  return amounts.reduce((sum, a) => sum + a, 0);
}

/** Profit on one line: (unitPrice − costPrice) × qty. Can be negative. */
export function lineProfitMinor(
  unitPriceMinor: MinorAmount,
  costPriceMinor: MinorAmount,
  quantity: number,
): MinorAmount {
  return (unitPriceMinor - costPriceMinor) * quantity;
}

export type CurrencyFormatterOptions = {
  /** ISO 4217 code. Default: "NGN" (₦). */
  currency?: string;
  /** BCP 47 locale. Default: "en-NG". */
  locale?: string;
};

/**
 * 150050 → "₦1,500.50"
 * Display-only; never parse this back into calculations.
 */
export function formatMoney(
  minor: MinorAmount,
  { currency = 'NGN', locale = 'en-NG' }: CurrencyFormatterOptions = {},
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(toMajor(minor));
}
