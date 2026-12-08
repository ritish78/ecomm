export const orderActionLabels = {
  processing: "Start processing",
  out_for_delivery: "Mark as out for delivery",
  completed: "Mark as delivered",
  cancelled: "Cancel Order",
};

export type OrderActionStatus = keyof typeof orderActionLabels;

export function getOrderStatusLabel(status: string) {
  if (status === "completed") return "Delivered";
  if (status === "out_for_delivery") return "Out for delivery";

  return status;
}

export const storeOrderEmptyMessages = {
  placed: "No orders are waiting to be packed.",
  processing: "No orders are being packed.",
  out_for_delivery: "No orders are out for delivery.",
  completed: "No orders have been delivered yet.",
  cancelled: "No orders have been cancelled.",
} satisfies Record<"placed" | OrderActionStatus, string>;

export type StoreOrderStatus = keyof typeof storeOrderEmptyMessages;

export function isStoreOrderStatus(value: unknown): value is StoreOrderStatus {
  return (
    typeof value === "string" && Object.hasOwn(storeOrderEmptyMessages, value)
  );
}

export function getOrderListUrl(
  path: string,
  page: number,
  status?: StoreOrderStatus
) {
  const query = new URLSearchParams();

  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));

  return query.size ? `${path}?${query}` : path;
}
