"use client";

import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Button from "../ui/Button";
import Link from "next/link";
import getOrderPaths from "@/lib/orderPaths";
import { ArrowRightIcon } from "@radix-ui/react-icons";
import {
  getOrderListUrl,
  getOrderStatusLabel,
  storeOrderEmptyMessages,
  StoreOrderStatus,
} from "@/lib/orderStatus";

type Props = {
  page: number;
  currency: string;
  storeId?: string;
  status?: StoreOrderStatus;
};

type OrderSummary = {
  id: string;
  storeName: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  total: string;
};

type OrdersPage = {
  data: OrderSummary[];
  hasMore: boolean;
};

type OrdersResponse = Partial<OrdersPage> & {
  message?: string;
};

export default function OrderHistory(props: Props) {
  const isRestoring = useAuthStore((state) => state.isRestoring);
  const currentUserId = useAuthStore((state) => state.user?.id);

  if (isRestoring) {
    return (
      <p role="status" className="py-6">
        Checking your account
      </p>
    );
  }

  return (
    <OrderList
      key={`${currentUserId ?? "guest"}-${props.storeId ?? "customer"}-${props.page}-${props.status ?? "all"}`}
      {...props}
    />
  );
}

function OrderList({ page, currency, storeId, status }: Props) {
  const router = useRouter();
  const { apiPath, pagePath } = getOrderPaths(storeId);

  const [orders, setOrders] = useState<OrdersPage | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: "10",
        });

        if (status) query.set("status", status);

        const response = await apiFetch(`${apiPath}?${query}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          const returnUrl = getOrderListUrl(pagePath, page, status);

          router.replace(`/login?redirect=${encodeURIComponent(returnUrl)}`);

          return;
        }

        //in case the user requestes to view the store orders
        if (response.status === 403) {
          throw new Error(
            "You do not have permission to view the store orders!"
          );
        }

        const result: OrdersResponse | null = await response
          .json()
          .catch(() => null);

        if (!response.ok) {
          throw new Error(result?.message || "Could not load your orders!");
        }

        if (
          !Array.isArray(result?.data) ||
          typeof result.hasMore !== "boolean"
        ) {
          throw new Error("Could not read your order history.");
        }

        if (!controller.signal.aborted) {
          setOrders({
            data: result.data,
            hasMore: result.hasMore,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load your orders."
          );
        }
      }
    }

    void loadOrders();

    return () => controller.abort();
  }, [page, attempt, router, apiPath, pagePath, status]);

  if (error) {
    return (
      <section className="mt-6 rounded-[22px] border border-(--brand-border) bg-white p-6">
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
          Try again
          <ArrowRightIcon
            className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
            aria-hidden="true"
          />
        </Button>
      </section>
    );
  }

  if (!orders) {
    return (
      <p role="status" className="py-6">
        Loading your orders.
      </p>
    );
  }

  const money = new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  });

  const date = new Intl.DateTimeFormat("en-AU", {
    dateStyle: "medium",
  });

  return (
    <div className="mt-6">
      {orders.data.length === 0 ? (
        <section className="rounded-[22px] border border-(--brand-border) bg-white p-6">
          <h2 className="font-display text-2xl font-[650]">
            {page > 1
              ? "No orders on this page."
              : status
                ? storeOrderEmptyMessages[status]
                : storeId
                  ? "No orders have been placed with this store yet."
                  : "You have not placed an order yet."}
          </h2>

          <Link
            href={
              page > 1
                ? getOrderListUrl(pagePath, 1, status)
                : status
                  ? pagePath
                  : "/"
            }
            className="mt-4 inline-block font-semibold underline underline-offset-4"
          >
            {page > 1
              ? "Back to first page"
              : status
                ? "View all orders"
                : "Browse groceries"}
          </Link>
        </section>
      ) : (
        <ul className="grid gap-4">
          {orders.data.map((order) => (
            <li
              key={order.id}
              className="rounded-[22px] border border-(--brand-border) bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                {/* currently, we are going to display the name of the store in the title of the order
                if we have many stores selling on our website then it will make sense
                but, currently I am only using it for one store so, I am seeing the same
                store name again and again. */}
                <h2 className="min-w-0 font-display text-2xl font-[650] wrap-anywhere">
                  {storeId
                    ? `Order #${order.id.slice(0, 8).toUpperCase()}`
                    : order.storeName}
                </h2>
                <time
                  dateTime={order.createdAt}
                  className="text-sm text-(--brand-muted)"
                >
                  {date.format(new Date(order.createdAt))}
                </time>
              </div>

              <p className="mt-2 text-sm">
                Order status:{" "}
                <span className="capitalize">
                  {getOrderStatusLabel(order.status)}
                </span>
                {" - "}
                Payment:{" "}
                <span className="capitalize">{order.paymentStatus}</span>
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-(--brand-border) pt-4">
                <strong>Total {money.format(Number(order.total))}</strong>

                <Link
                  href={`${pagePath}/${encodeURIComponent(order.id)}`}
                  className="text-sm font-semibold underline underline-offset-4"
                >
                  View order
                  <span className="sr-only"> {order.id}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || orders.hasMore) && (
        <nav
          aria-label="Order history pages"
          className="mt-6 flex items-center justify-center gap-5 text-sm"
        >
          {page > 1 && (
            <Link
              href={getOrderListUrl(pagePath, page - 1, status)}
              className="font-semibold underline"
            >
              Previous
            </Link>
          )}

          <span aria-current="page">Page {page}</span>

          {orders.hasMore && (
            <Link
              href={getOrderListUrl(pagePath, page + 1, status)}
              className="font-semibold underline"
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
