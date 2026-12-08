import Link from "next/link";

import ProductCard from "@/components/products/ProductCard";
import { getStoreFrontProducts } from "@/lib/storeFrontProducts";

export const metadata = {
  title: "Search groceries",
};

type Props = {
  searchParams: Promise<{
    q?: string | string[];
    page?: string | string[];
  }>;
};

function getSearchHref(keyword: string, page: number) {
  const params = new URLSearchParams({ q: keyword });

  if (page > 1) {
    params.set("page", String(page));
  }

  return `/search?${params}`;
}

export default async function SearchPage({ searchParams }: Props) {
  const { q, page } = await searchParams;

  const keyword = typeof q === "string" ? q.trim() : "";
  const requestedPage = typeof page === "string" ? Number(page) : 1;

  const currentPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const products = keyword
    ? await getStoreFrontProducts(keyword, currentPage)
    : null;

  const currency = process.env.STOREFRONT_CURRENCY || "AUD";

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 border-b-4 border-double border-(--brand) pb-4 font-display text-4xl font-semibold wrap-anywhere">
        {keyword ? `Search results for “${keyword}”` : "Search groceries"}
      </h1>

      {!keyword ? (
        <p>Enter a product name in the search box above.</p>
      ) : !products ? (
        <div role="alert">
          <p>We couldn’t load your search results.</p>

          <a
            href={getSearchHref(keyword, currentPage)}
            className="font-semibold underline"
          >
            Try again
          </a>
        </div>
      ) : products.data.length === 0 ? (
        <div className="wrap-anywhere">
          {currentPage === 1 ? (
            <p>No groceries found for “{keyword}”.</p>
          ) : (
            <Link
              href={getSearchHref(keyword, 1)}
              className="font-semibold underline"
            >
              No groceries on this page. Back to the first page
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              className="mt-6 flex items-center justify-center gap-5 text-sm"
            >
              {currentPage > 1 && (
                <Link
                  href={getSearchHref(keyword, currentPage - 1)}
                  className="font-semibold underline"
                >
                  Previous
                </Link>
              )}

              <span>
                Page {currentPage} of {products.totalPages}
              </span>

              {currentPage < products.totalPages && (
                <Link
                  href={getSearchHref(keyword, currentPage + 1)}
                  className="font-semibold underline"
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
