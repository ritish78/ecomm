"use client";

import { useAuthStore } from "@/store/authStore";

type Props = {
  storeId: string;
  currency: string;
};

export default function DeliverySettings({ storeId, currency }: Props) {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const isRestoring = useAuthStore((state) => state.isRestoring);

  if (isRestoring) {
    return (
      <p role="status" className="py-6">
        Checking your account
      </p>
    );
  }
}
