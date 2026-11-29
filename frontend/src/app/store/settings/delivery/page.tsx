import DeliverySettings from "@/components/store/DeliverySettings";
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

      {/* currently, i am only changing for one store */}
      {storeId ? (
        <DeliverySettings storeId={storeId} currency={currency} />
      ) : (
        <p role="alert" className="mt-6 text-sm text-[#a32135]">
          The storefront store id has not been configured.
        </p>
      )}
    </div>
  );
}
