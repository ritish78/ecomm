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

type FilterOption = {
  id: string;
  name: string;
};

const baseUrl =
  process.env.BACKEND_API_URL ??
  process.env.BACKEND_INTERNAL_API ??
  process.env.NEXT_PUBLIC_BACKEND_API_URL;

//we retrieve the brands and categories to display them in the filters
export async function getFilterOptions(type: "brands" | "categories") {
  if (!baseUrl) return null;

  try {
    const response = await fetch(
      `${baseUrl.replace(/\/+$/, "")}/api/v1/${type}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) return null;

    const data = await response.json();

    const options: FilterOption[] = data[type];

    if (!Array.isArray(options)) return null;

    //we only need the id and name for the dropdown
    return options
      .map(({ id, name }) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    console.error("Could not load product filters!", error);
    return null;
  }
}  

export async function getStoreFrontProducts(
  keyword: string,
  page: number,
  filters = new URLSearchParams()
) {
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
    url.searchParams.set(
      "sort",
      filters.get("sort") || (keyword ? "relevant" : "newest")
    );

    if (keyword) {
      url.searchParams.set("keyword", keyword);
    }

    //we only forward the filters that are supported by our backend
    for (const name of [
      "categoryId",
      "brandId",
      "minPrice",
      "maxPrice",
      "inStock",
    ]) {
      const value = filters.get(name);

      if (value) {
        url.searchParams.set(name, value);
      }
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
