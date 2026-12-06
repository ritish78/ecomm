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
