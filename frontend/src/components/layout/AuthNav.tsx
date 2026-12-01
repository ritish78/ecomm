"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  PersonIcon,
  ExitIcon,
  ReaderIcon,
  ArchiveIcon,
} from "@radix-ui/react-icons";

import { useAuthStore } from "@/store/authStore";
import Button from "../ui/Button";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export function AuthNav({ storeId }: { storeId?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth, isRestoring } = useAuthStore();

  const getInitials = (firstName: string, lastName: string) =>
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  const handleLogout = async () => {
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}/api/v1/auth/logout`,
        {
          method: "POST",
          credentials: "include",
        }
      );
    } finally {
      clearAuth();
      router.push("/login");
    }
  };

  //i was logging in using gmail during testing and the login was successful
  //but on page refresh, the user was logged out. I found out that it was
  //because the email was not verified. I will need to make when user logs in
  //using their gmail account, their email is verified automatically.
  //we wait for the saved session before showing the login link
  // if (isRestoring) {
  //   return (
  //     <span className="store-account-trigger" role="status">
  //       <PersonIcon className="h-5 w-5" aria-hidden="true" />
  //     </span>
  //   );
  // }

  if (!user) {
    return (
      <Link
        href={`/login?redirect=${encodeURIComponent(pathname)}`}
        className="store-account-trigger"
      >
        <PersonIcon className="h-5 w-5" aria-hidden="true" />
        Account
      </Link>
    );
  }

  return (
    <details
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.open = false;
          e.currentTarget.querySelector("summary")?.focus();
        }
      }}
      // The OnBlur was causing chrome to crash when clicking on the user name or user email
      // So, I have commented it out for now. The error does not occur in Firefox.
      // onBlur={(e) => {
      //   if (!e.currentTarget.contains(e.relatedTarget)) {
      //     e.currentTarget.open = false;
      //   }
      // }}
    >
      <summary
        className="store-account-trigger"
        aria-label={`Account for ${user.firstName}`}
      >
        <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#d9edf5] text-xs font-bold text-[#701634]">
          {user.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt=""
              width={32}
              height={32}
              className="h-full w-full object-cover"
            />
          ) : (
            getInitials(user.firstName, user.lastName)
          )}
        </span>

        <span className="hidden sm:inline">{user.firstName}</span>
      </summary>

      <div className="store-account-panel">
        <div className="mb-2 border-b border-[#dcc8cc] px-3 py-3">
          <p className="text-sm font-semibold">
            {user.firstName} {user.lastName}
          </p>

          <p className="mt-1 truncate text-xs text-[#795b65]">{user.email}</p>
        </div>

        <Link
          href="/orders"
          className="store-nav-link"
          onClick={(e) => {
            const menu = e.currentTarget.closest("details");

            if (menu) {
              menu.open = false;
            }
          }}
        >
          <span className="flex items-center gap-2">
            <ReaderIcon className="h-4 w-4" aria-hidden="true" />
            My orders
          </span>
        </Link>
        {!isRestoring && storeId && (
          <>
            <StoreOrdersLink
              key={`orders-${user.id}-${storeId}`}
              storeId={storeId}
            />

            <DeliverySettingsLink
              key={`${user.id}-${storeId}`}
              storeId={storeId}
            />
          </>
        )}

        <Button
          type="button"
          variant="destructive"
          onClick={handleLogout}
          className="mt-1"
        >
          <ExitIcon className="h-4 w-4" aria-hidden="true" />
          Log out
        </Button>
      </div>
    </details>
  );
}

function DeliverySettingsLink({ storeId }: { storeId: string }) {
  const [canManageDelivery, setCanManageDelivery] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function checkPermission() {
      try {
        const response = await apiFetch(
          `/api/v1/stores/${encodeURIComponent(storeId)}/shipping-settings/management`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setCanManageDelivery(response.ok);
        }
      } catch {
        //we only show the link when the backend confirms the user has permission
        if (!controller.signal.aborted) {
          setCanManageDelivery(false);
        }
      }
    }

    void checkPermission();

    return () => controller.abort();
  }, [storeId]);

  if (!canManageDelivery) return null;

  return (
    <Link
      href="/store/settings/delivery"
      className="store-nav-link"
      onClick={(event) => {
        const menu = event.currentTarget.closest("details");
        if (menu) menu.open = false;
      }}
    >
      <span className="flex items-center gap-2">
        <ArchiveIcon className="h-4 w-4" aria-hidden="true" />
        Delivery settings
      </span>
    </Link>
  );
}

function StoreOrdersLink({ storeId }: { storeId: string }) {
  const [canViewOrders, setCanViewOrders] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function checkPermission() {
      try {
        //we only neeed to check permission here because the menu
        //does not need the orders
        const response = await apiFetch(
          `/api/v1/stores/${encodeURIComponent(storeId)}/orders-access`,
          {
            method: "HEAD",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setCanViewOrders(response.ok);
        }
      } catch {
        if (!controller.signal.aborted) {
          setCanViewOrders(false);
        }
      }
    }

    void checkPermission();

    return () => controller.abort();
  }, [storeId]);

  if (!canViewOrders) return null;

  return (
    <Link
      href="/store/orders"
      className="store-nav-link"
      onClick={(event) => {
        const menu = event.currentTarget.closest("details");
        if (menu) menu.open = false;
      }}
    >
      <span className="flex items-center gap-2">
        <ReaderIcon className="h-4 w-4" aria-hidden="true" />
        Store orders
      </span>
    </Link>
  );
}
