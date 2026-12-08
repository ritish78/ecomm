import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import db, { Tx } from "../db";
import { orders, OrderStatus } from "../models/order.model";
import { cartItems } from "../models/cartItem.model";
import { productVariants } from "../models/productVariant.model";
import { orderItems } from "../models/orderItem.model";
import { FilterOrderInput, FilterStoreOrdersInput } from "../schema/order.schema";
import { orderStatusHistory } from "../models/orderStatusHistory.model";
import { users } from "../models/users.model";

type OrderScope = { userId: string } | { storeId: string };

export const lockOrderRequest = async (tx: Tx, currentUserId: string, requestId: string) => {
  //the lock exists even before the order has been inserted to the database
  //subsequent retries wait for the first request to finish
  const requestKey = `order:${currentUserId}:${requestId}`;

  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${requestKey}, 0))`);
};

export const findOrderByRequestId = async (tx: Tx, currentUserId: string, requestId: string) => {
  const [orderFromDatabase] = await tx
    .select()
    .from(orders)
    .where(and(eq(orders.userId, currentUserId), eq(orders.requestId, requestId)));

  return orderFromDatabase;
};

export const getStoreCartItemsForOrder = async (tx: Tx, cartId: string, storeId: string) => {
  return tx
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cartId), eq(cartItems.storeId, storeId)))
    .orderBy(asc(cartItems.id));
};

export const getProductVariantsForOrder = async (tx: Tx, variantIds: string[]) => {
  if (variantIds.length === 0) {
    return [];
  }

  //this read identifies that the product needs to be locked first
  //the service then reads each variant under its own row lock
  return tx
    .select()
    .from(productVariants)
    .where(inArray(productVariants.id, variantIds))
    .orderBy(asc(productVariants.id));
};

export const createOrder = async (tx: Tx, orderInfo: typeof orders.$inferInsert) => {
  const [order] = await tx.insert(orders).values(orderInfo).returning();

  return order;
};

export const createOrderItems = async (tx: Tx, items: (typeof orderItems.$inferInsert)[]) => {
  return tx.insert(orderItems).values(items).returning();
};

export const deleteOrderedCartItems = async (tx: Tx, cartId: string, storeId: string, itemIds: string[]) => {
  return tx
    .delete(cartItems)
    .where(and(eq(cartItems.cartId, cartId), eq(cartItems.storeId, storeId), inArray(cartItems.id, itemIds)))
    .returning({ id: cartItems.id });
};

export const getOrderItems = async (orderId: string, tx?: Tx) => {
  const database = tx ? tx : db;

  return database
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.id));
};

export const findOrderById = async (orderId: string, scope: OrderScope, tx?: Tx) => {
  const database = tx ? tx : db;

  const ownerCondition =
    "userId" in scope ? eq(orders.userId, scope.userId) : eq(orders.storeId, scope.storeId);

  const [orderFromDatabase] = await database
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), ownerCondition));

  return orderFromDatabase;
};

export const getOrders = async (scope: OrderScope, filters: FilterStoreOrdersInput, tx?: Tx) => {
  const database = tx ? tx : db;

  const ownerCondition =
    "userId" in scope ? eq(orders.userId, scope.userId) : eq(orders.storeId, scope.storeId);

  const ordersFromDatbase = await database
    .select({
      id: orders.id,
      storeId: orders.storeId,
      storeName: orders.storeName,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      subtotal: orders.subtotal,
      totalShippingFee: orders.totalShippingFee,
      total: orders.total,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
    })
    .from(orders)
    .where(
      and(
        ownerCondition,
        "storeId" in scope && filters.status ? eq(orders.status, filters.status) : undefined,
      ),
    )
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(filters.limit + 1)
    .offset((filters.page - 1) * filters.limit);

  return {
    page: filters.page,
    limit: filters.limit,
    hasMore: ordersFromDatbase.length > filters.limit,
    data: ordersFromDatbase.slice(0, filters.limit),
  };
};

export const hasStoreOrders = async (tx: Tx, storeId: string) => {
  const [orderFromDatabase] = await tx
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.storeId, storeId))
    .limit(1);

  return Boolean(orderFromDatabase);
};

export const startProcessingOrder = async (tx: Tx, storeId: string, orderId: string) => {
  const [orderFromDatabase] = await tx
    .update(orders)
    .set({ status: "processing", updatedAt: new Date() })
    .where(and(eq(orders.storeId, storeId), eq(orders.id, orderId), eq(orders.status, "placed")))
    .returning({ id: orders.id, status: orders.status });

  return orderFromDatabase;
};

//in the above function, we are setting the status to "processing" only if the current status is "placed"
//and when we want to make another status change, we need to create another function, so we
//are making this function which can change the status from any current status to a
//new status, but we will validate the allowed status changes in the service layer
export const updateOrderStatus = async (
  tx: Tx,
  storeId: string,
  orderId: string,
  currentStatus: OrderStatus,
  newStatus: OrderStatus,
) => {
  const [orderFromDatabase] = await tx
    .update(orders)
    .set({ status: newStatus, updatedAt: new Date() })
    .where(and(eq(orders.storeId, storeId), eq(orders.id, orderId), eq(orders.status, currentStatus)))
    .returning({ id: orders.id, status: orders.status });

  return orderFromDatabase;
};

export const addOrderStatusHistory = async (tx: Tx, entry: typeof orderStatusHistory.$inferInsert) => {
  await tx.insert(orderStatusHistory).values(entry);
};

export const getOrderStatusHistory = async (orderId: string, includeUser: boolean, tx: Tx) => {
  const fields = {
    id: orderStatusHistory.id,
    newStatus: orderStatusHistory.newStatus,
    changedAt: orderStatusHistory.changedAt,
  };

  const condition = eq(orderStatusHistory.orderId, orderId);
  const sort = [asc(orderStatusHistory.changedAt), asc(orderStatusHistory.id)];

  //we only retrieve the user's name for the staff order page
  if (includeUser) {
    return tx
      .select({
        ...fields,
        changedByName: sql<string | null>`
          nullif(trim(concat_ws(' ', ${users.firstName}, ${users.lastName})), '')
        `,
      })
      .from(orderStatusHistory)
      .leftJoin(users, eq(users.id, orderStatusHistory.changedByUserId))
      .where(condition)
      .orderBy(...sort);
  }

  return tx
    .select(fields)
    .from(orderStatusHistory)
    .where(condition)
    .orderBy(...sort);
};
