import type { Metadata } from "next";
import Link from "next/link";

import OrderHistory from "@/components/orders/OrdersHistory";
import {
  getOrderListUrl,
  getOrderStatusLabel,
  isStoreOrderStatus,
  storeOrderEmptyMessages,
} from "@/lib/orderStatus";

export const metadata: Metadata = {
  title: "Store orders - Ecomm",
};

type Props = {
  searchParams: Promise<{
    page?: string | string[];
    status?: string | string[];
  }>;
};

export default async function StoreOrdersPage({ searchParams }: Props) {
  const storeId = process.env.STOREFRONT_STORE_ID;

  if (!storeId) {
    return (
      <p role="alert" className="py-6">
        The storefront store id has not been configured
      </p>
    );
  }

  const { page, status } = await searchParams;
  const selectedStatus = isStoreOrderStatus(status) ? status : undefined;

  const requestedPage = typeof page === "string" ? Number(page) : 1;
  const currentPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const currency =
    process.env.STORE_CURRENCY || process.env.STOREFRONT_CURRENCY || "AUD";

  const statuses = Object.keys(storeOrderEmptyMessages).filter(
    isStoreOrderStatus
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="border-b-4 border-double border-(--brand) pb-6">
        <h1 className="font-display text-[clamp(36px,6vw,56px)] leading-tight font-[650]">
          Store orders
        </h1>
      </header>

      <nav
        aria-label="Filter orders by status"
        className="mt-6 flex flex-wrap gap-2"
      >
        {[undefined, ...statuses].map((status) => (
          <Link
            key={status ?? "all"}
            href={getOrderListUrl("/store/orders", 1, status)}
            aria-current={status === selectedStatus ? "page" : undefined}
            className="rounded-full border border-(--brand-border) px-4 py-2 text-sm font-semibold capitalize aria-[current=page]:bg-(--brand) aria-[current=page]:text-white"
          >
            {status ? getOrderStatusLabel(status) : "All"}
          </Link>
        ))}
      </nav>

      <OrderHistory
        storeId={storeId}
        page={currentPage}
        status={selectedStatus}
        currency={currency}
      />
    </div>
  );
}
