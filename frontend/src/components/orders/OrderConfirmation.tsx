"use client";

import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import Link from "next/link";
import getOrderPaths from "@/lib/orderPaths";
import { ArrowRightIcon } from "@radix-ui/react-icons";
import {
  getOrderStatusLabel,
  orderActionLabels,
  OrderActionStatus,
} from "@/lib/orderStatus";

type Props = {
  orderId: string;
  currency: string;
  storeId?: string;
};

type OrderResponse = Partial<OrderDetails> & {
  message?: string;
};

type OrderDetails = {
  // canStartProcessing?: boolean;
  allowedNextStatuses?: OrderActionStatus[];
  order: {
    id: string;
    storeName: string;
    status: string;
    paymentStatus: string;
    subtotal: string;
    totalShippingFee: string;
    total: string;
    addressSnapshot: {
      recipientName: string;
      phoneNumber: string;
      addressLineOne: string;
      addressLineTwo: string | null;
      locality: string;
      district: string | null;
      wardNumber: number | null;
      region: string;
      postalCode: string | null;
      countryCode: string;
      landmark: string | null;
      deliveryInstruction: string | null;
    };
  };
  items: {
    id: string;
    productName: string;
    weight: string;
    unit: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }[];
  statusHistory: {
    id: number;
    newStatus: string;
    changedAt: string;
    changedByName?: string | null;
  }[];
};

const orderDialogMessages: Record<
  OrderActionStatus,
  { title: string; description: string }
> = {
  processing: {
    title: "Start processing this order?",
    description: "Confirm that you’re ready to start packing this order.",
  },
  out_for_delivery: {
    title: "Mark this order as out for delivery?",
    description: "Confirm that the driver has left with the customer’s order.",
  },
  completed: {
    title: "Mark this order as delivered?",
    description: "Confirm that the customer has received their groceries.",
  },
  cancelled: {
    title: "Cancel this order?",
    description:
      "The customer will see this order as cancelled. This action cannot be undone.",
  },
};

export default function OrderConfirmation(props: Props) {
  const isRestoring = useAuthStore((state) => state.isRestoring);
  const currentUserId = useAuthStore((state) => state.user?.id);

  if (isRestoring) {
    return (
      <p role="status" className="mx-auto max-w-4xl p-6">
        Checking your account
      </p>
    );
  }

  return (
    <ConfirmationComponent
      key={`${currentUserId ?? "guest"}-${props.storeId ?? "customer"}-${props.orderId}`}
      {...props}
    />
  );
}

function ConfirmationComponent({ orderId, currency, storeId }: Props) {
  const router = useRouter();
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const orderDialogRef = useRef<HTMLDialogElement>(null);
  const [statusToConfirm, setStatusToConfirm] =
    useState<OrderActionStatus | null>(null);
  const [restockItems, setRestockItems] = useState(false);
  const { apiPath, pagePath } = getOrderPaths(storeId);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrder() {
      try {
        const response = await apiFetch(
          `${apiPath}/${encodeURIComponent(orderId)}`,
          { cache: "no-store", signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          const returnUrl = `${pagePath}/${encodeURIComponent(orderId)}`;
          router.replace(`/login?redirect=${encodeURIComponent(returnUrl)}`);

          return;
        }

        if (response.status === 403) {
          throw new Error("You do not have permission to view this order!");
        }

        const data: OrderResponse = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load your order!");
        }

        const { order, items, statusHistory } = data;

        if (
          !order ||
          order.id !== orderId ||
          !order.addressSnapshot ||
          !Array.isArray(items) ||
          !Array.isArray(statusHistory)
        ) {
          throw new Error("Could not read your order details!");
        }

        if (!controller.signal.aborted) {
          setDetails({
            order,
            items,
            statusHistory,
            allowedNextStatuses: data.allowedNextStatuses ?? [],
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error ? error.message : "Could not load your order"
          );
        }
      }
    }

    void loadOrder();

    return () => controller.abort();
  }, [orderId, attempt, router, apiPath, pagePath]);

  useEffect(() => {
    const dialog = orderDialogRef.current;

    //we open the dialog after the selected action and button style have been rendered
    if (statusToConfirm && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [statusToConfirm]);

  function handleOrderActions(nextStatus: OrderActionStatus) {
    if (
      !storeId ||
      !details?.allowedNextStatuses?.includes(nextStatus) ||
      isSaving
    ) {
      return;
    }

    //we are goingt to ask our staff to confirm the condition of the items each time
    setRestockItems(false);
    //we confirm that the customer received the order before marking it as delivered
    setStatusToConfirm(nextStatus);
    // orderDialogRef.current?.showModal();

    // void updateOrderStatus(nextStatus);
  }

  async function updateOrderStatus(nextStatus: OrderActionStatus) {
    if (
      !storeId ||
      !details?.allowedNextStatuses?.includes(nextStatus) ||
      isSaving
    ) {
      return;
    }

    setActionMessage("");
    setIsSaving(true);

    try {
      const response = await apiFetch(
        `${apiPath}/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: nextStatus,
            ...(nextStatus === "cancelled" && {
              expectedStatus: details.order.status,
            }),
            ...(nextStatus === "cancelled" &&
              details.order.status === "processing" && {
                restockItems,
              }),
          }),
        }
      );

      if (response.status === 401) {
        const returnUrl = `${pagePath}/${encodeURIComponent(orderId)}`;
        router.replace(`/login?redirect=${encodeURIComponent(returnUrl)}`);
        return;
      }

      if (!response.ok) {
        const data: { message?: string } | null = await response
          .json()
          .catch(() => null);

        if (response.status === 409) {
          //we keep the reason visible when we reload the order
          setActionMessage(
            data?.message ||
              "Could not update the order. Please review its current status."
          );
        } else {
          throw new Error(
            data?.message || "Could not update the order status!"
          );
        }
      }

      //another staff member might have already updated the order
      //we load the latest status and actions after a successful update or a 409
      setDetails(null);
      setAttempt((previous) => previous + 1);
    } catch (error) {
      setDetails(null);
      setError(
        error instanceof Error
          ? error.message
          : "Could not update the order status!"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (error) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10">
        <p role="alert" className="mb-4 text-sm text-[#a32135]">
          {error}
        </p>
        <Button
          type="button"
          className="tracking-wide group"
          onClick={() => {
            setError("");
            setAttempt((previous) => previous + 1);
          }}
        >
          Reload order
          <ArrowRightIcon
            className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
            aria-hidden="true"
          />
        </Button>
      </section>
    );
  }

  if (!details) {
    return (
      <p role="status" className="mx-auto max-w-4xl p-6">
        Loading your order
      </p>
    );
  }

  const { order, items } = details;
  const address = order.addressSnapshot;
  const priceFormatter = new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {actionMessage && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-[#dcc8cc] bg-[#fff0ed] px-4 py-3 text-sm text-[#a32135]"
        >
          {actionMessage}
        </p>
      )}
      <header className="border-b-4 border-double border-(--brand) pb-6">
        <h1 className="font-display text-[clamp(36px,6vw,56px)] leading-tight font-[650]">
          {storeId ? "Store order" : "Order confirmation"}
        </h1>

        <p className="mt-2 text-sm">{order.storeName}</p>
        <p className="mt-1 text-xs text-(--brand-muted) wrap-anywhere">
          Order number: {order.id}
        </p>
      </header>
      <dialog
        ref={orderDialogRef}
        aria-labelledby="order-dialog-title"
        aria-describedby="order-dialog-description"
        onClose={() => setStatusToConfirm(null)}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-[22px] border border-(--brand-border) bg-white p-0 text-(--brand) shadow-xl backdrop:bg-black/45"
      >
        <div className="border-b border-(--brand-border) bg-(--brand-blue) px-5 py-4 sm:px-6">
          <h2
            id="order-dialog-title"
            className="font-display text-2xl font-[650]"
          >
            {statusToConfirm && orderDialogMessages[statusToConfirm].title}
          </h2>
        </div>

        <div className="p-5 sm:p-6">
          <p id="order-dialog-description" className="text-sm leading-6">
            {statusToConfirm &&
              orderDialogMessages[statusToConfirm].description}
          </p>

          {statusToConfirm === "cancelled" && (
            <div className="mt-3 text-sm">
              {order.status === "placed" && (
                <p>The ordered quantities will be added back to stock.</p>
              )}

              {order.status === "processing" && (
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={restockItems}
                    onChange={(event) => setRestockItems(event.target.checked)}
                  />

                  <span>
                    All items are in the store and sellable. Add them back to
                    stock. Leave unchecked to cancel without restocking.
                  </span>
                </label>
              )}

              {order.status === "out_for_delivery" && (
                <p>
                  Stock will stay deducted until the returned items are checked.
                </p>
              )}
            </div>
          )}

          <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto]">
            <Button
              type="button"
              variant="secondary"
              className="whitespace-nowrap"
              onClick={() => orderDialogRef.current?.close()}
            >
              {statusToConfirm === "cancelled" ? "Keep order" : "Go back"}
            </Button>

            <Button
              type="button"
              variant={
                statusToConfirm === "cancelled" ? "destructive" : "primary"
              }
              className="group tracking-wide"
              disabled={isSaving || !statusToConfirm}
              onClick={() => {
                if (!statusToConfirm || isSaving) return;

                orderDialogRef.current?.close();
                void updateOrderStatus(statusToConfirm);
              }}
            >
              <span className="inline-flex items-center justify-center gap-2 whitespace-nowrap">
                {statusToConfirm && orderActionLabels[statusToConfirm]}
                <ArrowRightIcon
                  className="size-4 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                  aria-hidden="true"
                />
              </span>
            </Button>
          </div>
        </div>
      </dialog>

      <section className="mt-6 overflow-hidden rounded-[22px] border border-(--brand-border) bg-white">
        <div className="bg-(--brand-blue) px-5 py-4 sm:px-6">
          <h2 className="font-display text-2xl font-[650]">
            {storeId ? "Items to pack" : "Your order"}
          </h2>
          <p role="status" className="mt-1 text-sm">
            Order status:{" "}
            <span className="capitalize">
              {getOrderStatusLabel(order.status)}
            </span>
            {" - "}
            Payment: <span className="capitalize">{order.paymentStatus}</span>
          </p>

          {storeId &&
            details.allowedNextStatuses?.map((nextStatus) => (
              <Button
                key={nextStatus}
                type="button"
                className="mt-3 tracking-wide group"
                disabled={isSaving}
                onClick={() => handleOrderActions(nextStatus)}
              >
                {isSaving ? "Saving" : orderActionLabels[nextStatus]}

                {!isSaving && (
                  <ArrowRightIcon
                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                )}
              </Button>
            ))}
        </div>

        <div className="p-5 sm:p-6">
          <ul className="divide-y divide-(--brand-border)">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex justify-between gap-4 py-3 text-sm"
              >
                <div className="min-w-0 wrap-anywhere">
                  <strong>{item.productName}</strong>
                  <p className="mt-1 text-(--brand-muted)">
                    {Number(item.weight)} {item.unit} - {item.quantity} x{" "}
                    {priceFormatter.format(Number(item.unitPrice))}
                  </p>
                </div>

                <strong>{priceFormatter.format(Number(item.lineTotal))}</strong>
              </li>
            ))}
          </ul>

          <dl className="mt-4 grid gap-3 border-t border-(--brand-border) pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt>Subtotal</dt>
              <dd>{priceFormatter.format(Number(order.subtotal))}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Delivery</dt>
              <dd>{priceFormatter.format(Number(order.totalShippingFee))}</dd>
            </div>
            <div className="flex justify-between gap-3 text-lg font-bold">
              <dt>Total</dt>
              <dd>{priceFormatter.format(Number(order.total))}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mt-5 rounded-[22px] border border-(--brand-border) bg-white p-5 sm:p-6">
        <h2 className="font-display text-2xl font-[650]">Order history</h2>

        <ol className="mt-4 space-y-4 border-l border-(--brand-border) pl-4">
          {details.statusHistory.map((entry) => (
            <li key={entry.id}>
              <p className="font-semibold capitalize">
                {getOrderStatusLabel(entry.newStatus)}
              </p>

              <time
                dateTime={entry.changedAt}
                className="text-sm text-(--brand-muted)"
              >
                {new Date(entry.changedAt).toLocaleString("en-AU", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </time>

              {storeId && (
                <p className="text-sm wrap-anywhere">
                  By {entry.changedByName || "Unknown user"}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-5 rounded-[22px] border border-(--brand-border) bg-white p-5 sm:p-6">
        <h2 className="font-display text-2xl font-[650]">Delivery address</h2>

        <address className="mt-3 text-sm leading-6 wrap-anywhere not-italic">
          <strong>{address.recipientName}</strong>
          <p>{address.addressLineOne}</p>
          {address.addressLineTwo && <p>{address.addressLineTwo}</p>}
          <p>
            {[
              address.locality,
              address.wardNumber && `Ward ${address.wardNumber}`,
              address.district,
              address.region,
              address.postalCode,
              address.countryCode,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          <p>{address.phoneNumber}</p>
        </address>

        {address.landmark && (
          <p className="mt-3 text-sm">Landmark: {address.landmark}</p>
        )}
        {address.deliveryInstruction && (
          <p className="mt-2 text-sm wrap-anywhere">
            Delivery instructions: {address.deliveryInstruction}
          </p>
        )}
      </section>

      <Link
        href={pagePath}
        className="mt-6 mr-5 inline-block text-sm font-semibold underline underline-offset-4"
      >
        View all orders
      </Link>

      {!storeId && (
        <Link
          href="/cart"
          className="mt-6 inline-block text-sm font-semibold underline underline-offset-4"
        >
          Return to cart
        </Link>
      )}
    </div>
  );
}
