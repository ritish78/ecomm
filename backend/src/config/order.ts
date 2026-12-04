import type { OrderStatus } from "../models/order.model";

//we are going to allow the order status to be changed to certain statuses only
export const allowedToChangeOrderStatusTo: Record<OrderStatus, readonly OrderStatus[]> = {
  placed: ["processing", "cancelled"],
  processing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
