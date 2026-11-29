import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Delivery settings - Ecomm",
};

export default function DeliverySettingsPage() {
  const storeId = process.env.STOREFRONT_STORE_ID;
  const currency = process.env.STOREFRONT_CURRENCY || "AUD";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <header className="border-b-4 border-double border-(--brand) pb-6">
        <h1 className="font-display text-[clamp(36px,6vw,56px)] leading-tight font-[650]">
          Delivery settings
        </h1>
      </header>

      {/* Need to implement Delivery Settings component */}
    </div>
  );
}
