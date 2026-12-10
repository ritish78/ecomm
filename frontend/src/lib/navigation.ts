"use client";

import { usePathname, useSearchParams } from "next/navigation";

export function useCurrentNavHref() {
  const pathname = usePathname();
  const params = useSearchParams();

  if (pathname !== "/search") {
    return pathname;
  }

  const categoryId = params.get("categoryId");

  //the user might have applied other filters along with the category
  //we only need the category id to highlight the selected navigation link
  if (categoryId) {
    return `/search?categoryId=${encodeURIComponent(categoryId)}`;
  }

  return params.size ? "" : "/search";
}
