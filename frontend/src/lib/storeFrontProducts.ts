import { ProductSummary } from "@/components/products/ProductCard";

type ProductResponse = {
  products: {
    totalProducts: number;
    page: number;
    limit: number;
    totalPages: number;
    data: ProductSummary[];
  };
};

export async function getStoreFrontProducts(keyword: string, page: number) {
  const baseUrl =
    process.env.BACKEND_API_URL ??
    process.env.BACKEND_INTERNAL_API ??
    process.env.NEXT_PUBLIC_BACKEND_API_URL;

  const storeId = process.env.STOREFRONT_STORE_ID;

  if (!baseUrl || !storeId) {
    console.error(
      "The backend url or storefront store id has not been saved in env file."
    );

    return null;
  }

  try {
    const url = new URL(`${baseUrl.replace(/\/+$/, "")}/api/v1/products`);

    url.searchParams.set("storeId", storeId);
    url.searchParams.set("page", String(page));
    url.searchParams.set("limit", "8");
    url.searchParams.set("sort", keyword ? "relevant" : "newest");

    if (keyword) {
      url.searchParams.set("keyword", keyword);
    }

    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error("Could not fetch products!");
    }

    const data: ProductResponse = await response.json();

    if (!data.products || !Array.isArray(data.products.data)) {
      throw new Error("Could not read products data!");
    }

    return data.products;
  } catch (error) {
    console.error("Could not fetch storefront products!", error);
    return null;
  }
}
