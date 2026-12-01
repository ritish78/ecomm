import OrderConfirmation from "@/components/orders/OrderConfirmation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Store order - Ecomm",
};

type Props = {
  params: Promise<{ orderId: string }>;
};

export default async function StoreOrderPage({ params }: Props) {
  const { orderId } = await params;
  const storeId = process.env.STOREFRONT_STORE_ID;

  if (!storeId) {
    return (
      <p role="alert" className="py-6">
        The storefront store id has not been configured.
      </p>
    );
  }

  const currency =
    process.env.STORE_CURRENCY || process.env.STOREFRONT_CURRENCY || "AUD";

  return (
    <OrderConfirmation
      storeId={storeId}
      orderId={orderId}
      currency={currency}
    />
  );
}
