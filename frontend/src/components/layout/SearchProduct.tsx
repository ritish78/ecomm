"use client";

import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function SearchProduct() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const keyword =
    pathname === "/search" ? searchParams.get("q")?.trim() || "" : "";

  return (
    <form
      role="search"
      action="/search"
      method="get"
      className="store-search"
      onSubmit={(event) => {
        event.preventDefault();

        const value = new FormData(event.currentTarget).get("q");

        if (typeof value !== "string" || !value.trim()) return;

        //a new search always starts on the first page
        const params = new URLSearchParams({ q: value.trim() });
        router.push(`/search?${params}`);
      }}
    >
      <button type="submit" aria-label="Search groceries" className="shrink-0">
        <MagnifyingGlassIcon className="size-5" aria-hidden="true" />
      </button>

      <input
        key={pathname + searchParams.toString()}
        type="search"
        name="q"
        aria-label="Search products"
        placeholder="Search groceries"
        defaultValue={keyword}
        required
      />
    </form>
  );
}
