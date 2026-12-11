"use client";

import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { CartDetailsData } from "@/types/cart.types";
import { useEffect, useState } from "react";

export default function CartQuantityBadge() {
  const userId = useAuthStore((state) => state.user?.id);
  const isRestoring = useAuthStore((state) => state.isRestoring);
  const cartVersion = useCartStore((state) => state.cartVersion);

  if (isRestoring || !userId) return null;

  //a different user or a saved cart change needs a fresh count
  return <CartQuantity key={`${userId}-${cartVersion}`} />;
}

function CartQuantity() {
  const [totalQuantity, setTotalQuantity] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadQuantity() {
      try {
        const response = await apiFetch("/api/v1/cart", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok || controller.signal.aborted) return;

        const data: { cart: Pick<CartDetailsData, "totalQuantity"> } =
          await response.json();

        if (
          !controller.signal.aborted &&
          Number.isSafeInteger(data.cart?.totalQuantity)
        ) {
          setTotalQuantity(data.cart.totalQuantity);
        }
      } catch {
        //the cart link is still available if we could not load the quantity
      }
    }

    void loadQuantity();

    return () => controller.abort();
  }, []);

  if (totalQuantity < 1) return null;

  return (
    <span className="inline-flex min-w-5 justify-center rounded-full bg-[#d9edf5] px-1.5 text-xs/5 font-bold tabular-nums text-(--brand)">
      {totalQuantity}
      <span className="sr-only"> {totalQuantity === 1 ? "item" : "items"}</span>
    </span>
  );
}
