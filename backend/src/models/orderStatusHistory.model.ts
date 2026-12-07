import { sql } from "drizzle-orm";
import { index, pgTable, serial, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { orders, orderStatusEnum } from "./order.model";
import { users } from "./users.model";

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: serial("id").primaryKey(),

    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),

    //when the order is first placed, there is no previous status
    previousStatus: orderStatusEnum("previous_status"),
    newStatus: orderStatusEnum("new_status").notNull(),

    //we keep the history if the user who changed the status is deleted
    changedByUserId: uuid("changed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    changedAt: timestamp("changed_at")
      .notNull()
      .default(sql`clock_timestamp()`),
  },
  (table) => [
    index("order_status_history_order_time").on(table.orderId, table.changedAt, table.id),

    //an order can only be placed once
    uniqueIndex("order_status_history_one_placed")
      .on(table.orderId)
      .where(sql`${table.newStatus} = 'placed'`),
  ],
);
