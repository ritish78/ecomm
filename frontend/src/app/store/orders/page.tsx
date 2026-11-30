import OrderHistory from "@/components/orders/OrdersHistory";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Store orders - Ecomm",
};

type Props = {
  searchParams: Promise<{ page?: string | string[] }>;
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

  const { page } = await searchParams;
  const requestedPage = typeof page === "string" ? Number(page) : 1;
  const currentPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const currency =
    process.env.STORE_CURRENCY || process.env.STOREFRONT_CURRENCY || "AUD";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="border-b-4 border-double border-(--brand) pb-6">
        <h1 className="font-display text-[clamp(36px,6vw,56px)] leading-tight font-[650]">
          Store orders
        </h1>
      </header>

      {/* Need to modify OrderHistory component to optionally accept storeId and use it to fetch the order history */}
    </div>
  );
}
