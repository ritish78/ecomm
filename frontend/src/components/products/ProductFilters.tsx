"use client";

import { ArrowRightIcon, Cross2Icon } from "@radix-ui/react-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

type FilterOption = {
  id: string;
  name: string;
};

type Props = {
  query: string;
  currency: string;
  categories: FilterOption[] | null;
  brands: FilterOption[] | null;
  children: ReactNode;
};

export default function ProductFilters({
  query,
  currency,
  categories,
  brands,
  children,
}: Props) {
  const router = useRouter();

  const [open, setOpen] = useState(false);

  const params = new URLSearchParams(query);
  const keyword = params.get("q") || "";

  //we remove only the keyword and keep the remaining filters
  function removeKeyword() {
    const searchParams = new URLSearchParams(query);

    searchParams.delete("q");
    searchParams.delete("page");

    router.push(searchParams.size ? `/search?${searchParams}` : "/search");
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_1fr]">
      <aside className="rounded-[22px] border border-(--brand-border) bg-white p-5">
        <h2 className="hidden font-display text-2xl font-[650] lg:block">
          Filters
        </h2>

        <button
          type="button"
          className="flex w-full cursor-pointer items-center justify-between font-semibold lg:hidden"
          aria-expanded={open}
          aria-controls="product-filters"
          onClick={() => setOpen(!open)}
        >
          Filters
          <span aria-hidden="true" className="text-xl">
            {open ? "-" : "+"}
          </span>
        </button>

        <form
          id="product-filters"
          className={`mt-4 gap-4 text-sm lg:grid ${open ? "grid" : "hidden"}`}
          onSubmit={(event) => {
            event.preventDefault();

            const values = new FormData(event.currentTarget);
            const searchParams = new URLSearchParams(query);

            //we keep the search term and sorting when applying filters
            for (const [name, value] of values) {
              if (value) {
                searchParams.set(name, String(value));
              } else {
                searchParams.delete(name);
              }
            }

            //an unchecked checkbox is not included in FormData
            if (!values.has("inStock")) {
              searchParams.delete("inStock");
            }

            router.push(`/search?${searchParams}`);
          }}
        >
          {keyword && (
            <div className="grid gap-2">
              <p className="font-medium">Search keyword</p>

              <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-(--brand-border) bg-(--brand-blue) px-3 py-2">
                <span className="min-w-0 wrap-anywhere">{keyword}</span>

                <button
                  type="button"
                  aria-label="Remove search keyword"
                  className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-(--brand) transition-colors hover:bg-(--brand)/10"
                  onClick={removeKeyword}
                >
                  <Cross2Icon className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
          {(["categoryId", "brandId"] as const).map((name) => {
            const options = name === "categoryId" ? categories : brands;

            const label = name === "categoryId" ? "Category" : "Brand";

            return (
              <label key={name} className="grid min-w-0 gap-2 font-medium">
                {label}

                <select
                  name={name}
                  disabled={!options}
                  defaultValue={params.get(name) || ""}
                  className="brand-input w-full min-w-0 cursor-pointer"
                >
                  <option value="">
                    {options ? "All" : "Could not load options"}
                  </option>

                  {options?.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}

          <div className="border-t border-(--brand-border) pt-4">
            <h3 className="mb-3 font-semibold">Price ({currency})</h3>

            <div className="grid gap-4">
              {["minPrice", "maxPrice"].map((name) => (
                <label key={name} className="grid min-w-0 gap-2">
                  {name === "minPrice" ? "Minimum price" : "Maximum price"}

                  <input
                    type="number"
                    name={name}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    defaultValue={params.get(name) || ""}
                    className="brand-input w-full min-w-0"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-(--brand-border) pt-4">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                name="inStock"
                value="true"
                defaultChecked={params.get("inStock") === "true"}
                className="size-4 cursor-pointer accent-(--brand)"
              />
              In stock only
            </label>
          </div>

          <button
            type="submit"
            className="brand-button mt-2 w-full tracking-wide group"
          >
            Apply filters
            <ArrowRightIcon
              className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
              aria-hidden="true"
            />
          </button>

          <Link
            href="/search"
            onClick={(event) => {
              event.currentTarget.closest("form")?.reset();
            }}
            className="text-center font-semibold underline underline-offset-4"
          >
            Clear filters
          </Link>
        </form>
      </aside>

      <div className="min-w-0">
        <label className="mb-5 flex items-center justify-end gap-3 text-sm">
          <span className="shrink-0 font-medium">Sort by</span>

          <select
            className="brand-input min-w-0 cursor-pointer"
            defaultValue={params.get("sort") || "relevant"}
            onChange={(event) => {
              const searchParams = new URLSearchParams(query);

              searchParams.set("sort", event.target.value);

              //when the sorting changes, we start from the first page
              router.push(`/search?${searchParams}`);
            }}
          >
            <option value="relevant">Most relevant</option>
            <option value="price_asc">Price - Low to high</option>
            <option value="price_desc">Price - High to low</option>
            <option value="name_asc">Name - A to Z</option>
            <option value="name_desc">Name - Z to A</option>
            <option value="newest">Newest arrivals</option>
          </select>
        </label>

        {children}
      </div>
    </div>
  );
}
