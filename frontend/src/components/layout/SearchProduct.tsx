"use client";

import { Cross2Icon, MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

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
  const listId = useId();

  const [searchTerm, setSearchTerm] = useState(keyword);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<
    { name: string; slug: string }[]
  >([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const term = searchTerm.trim();
  const isOpen = showSuggestions && suggestions.length > 0;

  useEffect(() => {
    if (!showSuggestions || term.length < 2) return;

    const controller = new AbortController();

    async function loadSuggestions() {
      try {
        const params = new URLSearchParams({ q: term });
        const response = await fetch(`/api/search/suggestions?${params}`, {
          signal: controller.signal,
        });

        if (!response.ok) return;

        const products = await response.json();

        if (!controller.signal.aborted) {
          setSuggestions(products);
        }
      } catch {
        //the user can still submit the full search if suggestions fail
      }
    }

    const timer = window.setTimeout(loadSuggestions, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [showSuggestions, term]);

  function closeSuggestions() {
    setShowSuggestions(false);
    setSelectedIndex(-1);
    setSuggestions([]);
  }

  function openProduct(slug: string) {
    closeSuggestions();
    router.push(`/product/${encodeURIComponent(slug)}`);
  }

  return (
    <form
      role="search"
      action="/search"
      method="get"
      className="store-search relative"
      onSubmit={(event) => {
        event.preventDefault();
        closeSuggestions();

        const params = new URLSearchParams();

        //if the user does not provide a keyword, we display all groceries
        if (term) params.set("q", term);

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
        role="combobox"
        autoComplete="off"
        aria-label="Search products"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-activedescendant={
          isOpen && selectedIndex >= 0
            ? `${listId}-${selectedIndex}`
            : undefined
        }
        placeholder="Search groceries"
        value={searchTerm}
        onFocus={() => setShowSuggestions(term.length >= 2)}
        onBlur={closeSuggestions}
        onChange={(event) => {
          const value = event.target.value;

          if (value.trim() !== term) {
            setSuggestions([]);
            setSelectedIndex(-1);
          }

          setSearchTerm(value);
          setShowSuggestions(value.trim().length >= 2);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;

          if (event.key === "Escape") {
            event.preventDefault();
            closeSuggestions();
          } else if (isOpen && event.key === "ArrowDown") {
            event.preventDefault();
            setSelectedIndex((index) => (index + 1) % suggestions.length);
          } else if (isOpen && event.key === "ArrowUp") {
            event.preventDefault();
            setSelectedIndex((index) =>
              index <= 0 ? suggestions.length - 1 : index - 1
            );
          } else if (isOpen && event.key === "Enter" && selectedIndex >= 0) {
            event.preventDefault();
            openProduct(suggestions[selectedIndex].slug);
          }
        }}
      />

      {searchTerm.length > 0 && (
        <button
          type="button"
          aria-label="Clear search"
          className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-(--brand) hover:bg-(--brand)/10"
          onClick={() => {
            closeSuggestions();
            setSearchTerm("");
            inputRef.current?.focus();
          }}
        >
          <Cross2Icon className="size-4" aria-hidden="true" />
        </button>
      )}

      <ul
        id={listId}
        role="listbox"
        aria-label="Suggested products"
        hidden={!isOpen}
        className="absolute inset-x-0 top-full z-50 mt-1 rounded-xl border border-(--brand)/20 bg-white p-1 text-sm text-(--brand) shadow-lg"
      >
        {suggestions.map((product, index) => (
          <li
            key={product.slug}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === selectedIndex}
            className="cursor-pointer rounded-lg px-3 py-2 wrap-break-word hover:bg-(--brand)/10 aria-selected:bg-(--brand)/10"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => openProduct(product.slug)}
          >
            {product.name}
          </li>
        ))}
      </ul>
    </form>
  );
}
