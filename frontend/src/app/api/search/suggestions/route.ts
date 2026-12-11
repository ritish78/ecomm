import { getStoreFrontProducts } from "@/lib/storeFrontProducts";

export async function GET(request: Request) {
  const keyword = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (keyword.length < 2) return Response.json([]);

  const products = await getStoreFrontProducts(keyword, 1, undefined, 5); //we are fetching only 5 results

  if (!products) return Response.json([], { status: 502 });

  const suggestions = products.data.map((product) => ({
    name: product.name,
    slug: product.slug,
  }));

  return Response.json(suggestions);
}
