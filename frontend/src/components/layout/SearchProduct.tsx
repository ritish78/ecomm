"use client";

import { Cross2Icon, MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";

export default function SearchProduct() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const keyword =
    pathname === "/search" ? searchParams.get("q")?.trim() || "" : "";

  //when the user goes back to their search, we show the term from the url
  return (
    <SearchForm
      key={`${pathname}?${searchParams.toString()}`}
      keyword={keyword}
    />
  );
}

function SearchForm({ keyword }: { keyword: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = useState(keyword);

  return (
    <form
      role="search"
      action="/search"
      method="get"
      className="store-search"
      onSubmit={(event) => {
        event.preventDefault();

        const value = searchTerm.trim();

        if (typeof value !== "string") return;

        const params = new URLSearchParams();

        //if the user does not provide a keyword, we display all groceries
        if (value.trim()) {
          params.set("q", value.trim());
        }

        router.push(params.size ? `/search?${params}` : "/search");
      }}
    >
      <button type="submit" aria-label="Search groceries" className="shrink-0">
        <MagnifyingGlassIcon className="size-5" aria-hidden="true" />
      </button>

      <input
        ref={inputRef}
        type="search"
        name="q"
        aria-label="Search products"
        placeholder="Search groceries"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
      />

      {searchTerm.length > 0 && (
        <button
          type="button"
          aria-label="Clear search"
          className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-(--brand) hover:bg-(--brand)/10"
          onClick={() => {
            setSearchTerm("");
            inputRef.current?.focus();
          }}
        >
          <Cross2Icon className="size-4" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
