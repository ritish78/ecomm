import Link from "next/link";
import { Suspense } from "react";

import {
  siteConfig,
  getNavigationItems,
  type NavGroup,
} from "@/config/siteConfig";

import { getFilterOptions } from "@/lib/storeFrontProducts";

import { MainNav } from "./MainNav";
import { AuthNav } from "./AuthNav";
import { MobileNav } from "./MobileNav";
import BrandFlower from "../ui/BrandFlower";
import { Icons } from "../ui/Icons";
import SearchProduct from "./SearchProduct";
import CartQuantityBadge from "../cart/CartQuantityBadge";

export default function SiteHeader() {
  return (
    <header className="store-header">
      <div className="store-header-top">
        <div className="store-header-inner">
          <Link
            href="/"
            className="store-logo"
            aria-label={`${siteConfig.name} home`}
          >
            <span className="brand-heading store-logo-name uppercase">
              {siteConfig.name}
            </span>

            <span className="store-logo-caption">
              Grocery &amp;
              <br />
              good things
            </span>
          </Link>

          <Suspense
            fallback={<div className="store-search" aria-hidden="true" />}
          >
            <SearchProduct />
          </Suspense>

          <div className="store-header-actions">
            <AuthNav storeId={process.env.STOREFRONT_STORE_ID} />

            <Link
              href="/cart"
              className="flex min-h-11 items-center gap-2 border-l border-white/30 pl-4 text-sm"
            >
              <Icons.cart className="h-6 w-6" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Cart</span>
              <span className="inline-flex min-w-5 shrink-0 justify-center">
                <CartQuantityBadge />
              </span>
            </Link>
          </div>
        </div>
      </div>

      <Suspense
        fallback={<div className="store-header-bottom" aria-hidden="true" />}
      >
        <CategoryNavigation />
      </Suspense>
    </header>
  );
}

async function CategoryNavigation() {
  const categories = await getFilterOptions("categories");

  const items = getNavigationItems(categories ?? []);

  return <StoreMenus items={items} />;
}

function StoreMenus({ items }: { items: NavGroup[] }) {
  return (
    <>
      <div className="store-header-bottom">
        <div className="store-header-bottom-inner">
          <BrandFlower />

          <MainNav items={items} />

          <BrandFlower />
        </div>
      </div>

      <MobileNav items={items} />
    </>
  );
}
