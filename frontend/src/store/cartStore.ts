import { create } from "zustand";

export const useCartStore = create(() => ({ cartVersion: 0 }));

export function refreshCartQuantity() {
  useCartStore.setState(({ cartVersion }) => ({
    cartVersion: cartVersion + 1,
  }));
}
