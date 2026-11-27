"use client";

import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Props = {
  page: number;
  currency: string;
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

  //   Now, need to create Order List component
}

function OrderList({ page, currency }: Props) {
  const router = useRouter();

  const [orders, setOrders] = useState<OrdersPage | null>(null);
  const [error, setErrors] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      try {
      } catch (error) {}
    }
  }, []);
}
