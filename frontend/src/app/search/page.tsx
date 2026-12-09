import Link from "next/link";

import ProductCard from "@/components/products/ProductCard";
import ProductFilters from "@/components/products/ProductFilters";

import {
  getFilterOptions,
  getStoreFrontProducts,
} from "@/lib/storeFrontProducts";

export const metadata = {
  title: "Search groceries",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({ searchParams }: Props) {
  const values = await searchParams;

  const params = new URLSearchParams();

  //we only accept the search parameters that we support
  for (const name of [
    "q",
    "categoryId",
    "brandId",
    "minPrice",
    "maxPrice",
    "inStock",
    "sort",
  ]) {
    const value = values[name];

    if (typeof value === "string" && value.trim()) {
      params.set(name, value.trim());
    }
  }

  const keyword = params.get("q") || "";

  const requestedPage =
    typeof values.page === "string" ? Number(values.page) : 1;

  const currentPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  //we keep the selected filters when navigating between pages
  function getSearchHref(page: number) {
    const query = new URLSearchParams(params);

    if (page > 1) {
      query.set("page", String(page));
    }

    return `/search?${query}`;
  }

  const minPrice = params.get("minPrice");
  const maxPrice = params.get("maxPrice");

  const invalidPrice = [minPrice, maxPrice].some(
    (value) => value && !/^\d+(\.\d{1,2})?$/.test(value)
  );

  const priceError =
    invalidPrice ||
    (minPrice && maxPrice && Number(minPrice) > Number(maxPrice));

  //these requests are independent of each other
  //so we can retrieve them at the same time
  const [categories, brands, products] = await Promise.all([
    getFilterOptions("categories"),
    getFilterOptions("brands"),
    priceError ? null : getStoreFrontProducts(keyword, currentPage, params),
  ]);

  const currency = process.env.STOREFRONT_CURRENCY || "AUD";

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 border-b-4 border-double border-(--brand) pb-5">
        <h1 className="font-display text-[clamp(32px,5vw,48px)] leading-tight font-[650] wrap-anywhere">
          {keyword ? `Search results for “${keyword}”` : "All groceries"}
        </h1>

        {products && (
          <p className="mt-2 text-sm text-(--brand-muted)">
            {products.totalProducts}{" "}
            {products.totalProducts === 1 ? "product" : "products"} found
          </p>
        )}
      </header>

      <ProductFilters
        key={params.toString()}
        query={params.toString()}
        categories={categories}
        brands={brands}
        currency={currency}
      >
        {priceError ? (
          <p
            role="alert"
            className="rounded-xl border border-(--brand-border) bg-[#fff0ed] px-4 py-3 text-sm text-[#a32135]"
          >
            Please enter valid prices. The minimum price cannot be greater than
            the maximum price.
          </p>
        ) : !products ? (
          <div
            role="alert"
            className="rounded-[22px] border border-(--brand-border) bg-white p-6"
          >
            <h2 className="font-display text-2xl font-[650]">
              We could not load your search results.
            </h2>

            <a
              href={getSearchHref(currentPage)}
              className="mt-4 inline-block font-semibold underline underline-offset-4"
            >
              Try again
            </a>
          </div>
        ) : products.data.length === 0 ? (
          <div className="rounded-[22px] border border-(--brand-border) bg-white p-6 wrap-anywhere">
            {currentPage === 1 ? (
              <>
                <h2 className="font-display text-2xl font-[650]">
                  {keyword
                    ? `No groceries found for “${keyword}”.`
                    : "No groceries match these filters."}
                </h2>

                <p className="mt-2 text-sm text-(--brand-muted)">
                  Try another search or change your filters.
                </p>
              </>
            ) : (
              <>
                <p>No groceries on this page.</p>

                <Link
                  href={getSearchHref(1)}
                  className="mt-4 inline-block font-semibold underline underline-offset-4"
                >
                  Back to first page
                </Link>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.data.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                />
              ))}
            </div>

            {products.totalPages > 1 && (
              <nav
                aria-label="Search result pages"
                className="mt-8 flex items-center justify-center gap-5 text-sm"
              >
                {currentPage > 1 && (
                  <Link
                    href={getSearchHref(currentPage - 1)}
                    className="font-semibold underline underline-offset-4"
                  >
                    Previous
                  </Link>
                )}

                <span>
                  Page {currentPage} of {products.totalPages}
                </span>

                {currentPage < products.totalPages && (
                  <Link
                    href={getSearchHref(currentPage + 1)}
                    className="font-semibold underline underline-offset-4"
                  >
                    Next
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </ProductFilters>
    </section>
  );
}
