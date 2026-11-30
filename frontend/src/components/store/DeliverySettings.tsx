"use client";

import { useAuthStore } from "@/store/authStore";
import Button from "../ui/Button";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { ArrowRightIcon } from "@radix-ui/react-icons";

type Props = {
  storeId: string;
  currency: string;
};

type ShippingSettings = {
  storeId: string;
  shippingFee: string | null;
  freeShippingThreshold: string | null;
};

type ShippingSettingsResponse = {
  message?: string;
  shippingSettings?: ShippingSettings;
};

const loginUrl = "/login?redirect=%2Fstore%2Fsettings%2Fdelivery";

//the backend accepts up to eight digits before the decimal and two after it
const amountPattern = /^(0|[1-9]\d{0,7})(\.\d{1,2})?$/;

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

  return (
    <DeliverySettingsForm
      key={`${currentUserId ?? "guest"}-${storeId}`}
      storeId={storeId}
      currency={currency}
    />
  );
}

function DeliverySettingsForm({ storeId, currency }: Props) {
  const router = useRouter();
  const endpoint = `/api/v1/stores/${encodeURIComponent(storeId)}/shipping-settings`;

  const [shippingFee, setShippingFee] = useState("");
  const [freeShippingThreshold, setFreeShippingThreshold] = useState("");

  const [isLoaded, setIsLoaded] = useState(false);
  const [isForbidden, setIsForbidden] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  const savingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      try {
        const response = await apiFetch(`${endpoint}/management`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          router.replace(loginUrl);
          return;
        }

        if (response.status === 403) {
          setIsForbidden(true);
          return;
        }

        const data: ShippingSettingsResponse | null = await response
          .json()
          .catch(() => null);

        if (controller.signal.aborted) return;

        if (!response.ok) {
          throw new Error(data?.message || "Could not load delivery settings.");
        }

        const settings = data?.shippingSettings;

        if (!settings || settings.storeId !== storeId) {
          throw new Error("Could not read the store's delivery settings.");
        }

        setShippingFee(settings.shippingFee ?? "");
        setFreeShippingThreshold(settings.freeShippingThreshold ?? "");
        setIsLoaded(true);
      } catch (error) {
        if (controller.signal.aborted) return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Could not load delivery settings."
        );
      }
    }

    void loadSettings();

    return () => controller.abort();
  }, [endpoint, storeId, router, attempt]);

  async function saveSettings(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (savingRef.current) return;

    setSaveError("");
    setMessage("");

    const fee = shippingFee.trim();
    const threshold = freeShippingThreshold.trim();

    if (!amountPattern.test(fee)) {
      setSaveError("Enter a standard delivery fee such as 5.00 or 0.00.");
      return;
    }

    if (
      threshold &&
      (!amountPattern.test(threshold) || Number(threshold) <= 0)
    ) {
      setSaveError("Enter a threshold greater than zero, or leave it blank.");
      return;
    }

    savingRef.current = true;
    setIsSaving(true);

    try {
      const response = await apiFetch(endpoint, {
        method: "PUT",
        body: JSON.stringify({
          shippingFee: fee,
          //a blank threshold means the store has no free delivery threshold
          freeShippingThreshold: threshold || null,
        }),
      });

      if (response.status === 401) {
        router.replace(loginUrl);
        return;
      }

      if (response.status === 403) {
        setIsForbidden(true);
        return;
      }

      const data: ShippingSettingsResponse | null = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || "Could not save delivery settings.");
      }

      const settings = data?.shippingSettings;

      if (!settings || settings.storeId !== storeId) {
        throw new Error(
          "Could not confirm the saved settings. Reload the page to check."
        );
      }

      //we display the amounts returned by the backend after saving
      setShippingFee(settings.shippingFee ?? "");
      setFreeShippingThreshold(settings.freeShippingThreshold ?? "");
      setMessage("Delivery settings saved.");
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Could not save delivery settings."
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  if (isForbidden) {
    //currently, i am returning this message but we could also redirect the user to the homepage
    return (
      <p
        role="alert"
        className="mt-6 rounded-xl border border-(--brand-border) bg-white p-5 text-sm"
      >
        You do not have permission to manage delivery settings for this store.
      </p>
    );
  }

  if (loadError) {
    return (
      <section className="mt-6 rounded-[22px] border border-(--brand-border) bg-white p-6">
        <p role="alert" className="mb-4 text-sm text-[#a32135]">
          {loadError}
        </p>

        <Button
          type="button"
          onClick={() => {
            setLoadError("");
            setAttempt((previous) => previous + 1);
          }}
        >
          Try again
        </Button>
      </section>
    );
  }

  if (!isLoaded) {
    return (
      <p role="status" className="py-6">
        Loading delivery settings
      </p>
    );
  }

  return (
    <form
      onSubmit={saveSettings}
      className="mt-6 rounded-[22px] border border-(--brand-border) bg-white p-5 sm:p-6"
    >
      <fieldset disabled={isSaving} className="grid gap-5">
        <div>
          <label htmlFor="shippingFee" className="block text-sm font-semibold">
            Standard delivery fee ({currency})
          </label>

          <input
            id="shippingFee"
            type="text"
            inputMode="decimal"
            required
            maxLength={11}
            value={shippingFee}
            aria-describedby="shippingFeeHint"
            onChange={(event) => {
              setShippingFee(event.target.value);
              setMessage("");
              setSaveError("");
            }}
            className="mt-2 min-h-11 w-full rounded-xl border border-(--brand-border) px-3 sm:max-w-xs"
          />

          <p id="shippingFeeHint" className="mt-1 text-xs text-(--brand-muted)">
            Enter 0.00 for free standard delivery.
          </p>
        </div>

        <div>
          <label
            htmlFor="freeShippingThreshold"
            className="block text-sm font-semibold"
          >
            Free standard delivery threshold ({currency}, optional)
          </label>

          <input
            id="freeShippingThreshold"
            type="text"
            inputMode="decimal"
            maxLength={11}
            value={freeShippingThreshold}
            aria-describedby="thresholdHint"
            onChange={(event) => {
              setFreeShippingThreshold(event.target.value);
              setMessage("");
              setSaveError("");
            }}
            className="mt-2 min-h-11 w-full rounded-xl border border-(--brand-border) px-3 sm:max-w-xs"
          />

          <p
            id="thresholdHint"
            className="mt-1 text-xs leading-5 text-(--brand-muted)"
          >
            Standard delivery is free when the items subtotal reaches this
            amount. Leave blank to turn off the threshold. Item specific
            delivery fees still apply.
          </p>
        </div>

        {saveError && (
          <p role="alert" className="text-sm text-[#a32135]">
            {saveError}
          </p>
        )}
        <p
          role="status"
          className={message ? "text-sm font-medium" : "sr-only"}
        >
          {message}
        </p>

        <div>
          <Button
            type="submit"
            disabled={isSaving}
            className="tracking-wide group"
          >
            {isSaving ? "Saving" : "Save settings"}
            <ArrowRightIcon
              className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
              aria-hidden="true"
            />
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
