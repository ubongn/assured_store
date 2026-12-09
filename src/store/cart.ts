import { create } from 'zustand';

import type { Product, UUID } from '@/domain';

export type CartLine = {
  productId: UUID;
  name: string;
  /** Price captured when added (can be overridden at checkout later). */
  unitPriceMinor: number;
  costPriceMinor: number;
  /** Stock available when added — re-validated when the sale commits. */
  available: number;
  quantity: number;
};

type CartState = {
  lines: CartLine[];
  /** Adds one unit, or increments an existing line (capped at available stock). */
  add: (product: Product) => void;
  setQuantity: (productId: UUID, quantity: number) => void;
  remove: (productId: UUID) => void;
  clear: () => void;
};

export const useCart = create<CartState>((set) => ({
  lines: [],

  add: (product) =>
    set((state) => {
      if (product.quantity <= 0) return state;

      const existing = state.lines.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity >= existing.available) return state;
        return {
          lines: state.lines.map((line) =>
            line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line,
          ),
        };
      }

      return {
        lines: [
          ...state.lines,
          {
            productId: product.id,
            name: product.name,
            unitPriceMinor: product.sellingPriceMinor,
            costPriceMinor: product.costPriceMinor,
            available: product.quantity,
            quantity: 1,
          },
        ],
      };
    }),

  setQuantity: (productId, quantity) =>
    set((state) => ({
      lines:
        quantity <= 0
          ? state.lines.filter((line) => line.productId !== productId)
          : state.lines.map((line) =>
              line.productId === productId
                ? { ...line, quantity: Math.min(quantity, line.available) }
                : line,
            ),
    })),

  remove: (productId) =>
    set((state) => ({ lines: state.lines.filter((line) => line.productId !== productId) })),

  clear: () => set({ lines: [] }),
}));

export function cartSubtotalMinor(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPriceMinor * line.quantity, 0);
}
