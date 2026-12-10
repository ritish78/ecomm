export const siteConfig = {
  name: "Ecomm",
  description: "Your one stop online store",
  mainNav: [
    {
      title: "Rice & Grains",
      categorySlugs: [
        "rice-grains",
        "rice",
        "basmati-rice",
        "basmati",
        "beaten-rice-chiura",
        "chiura",
        "flour",
      ],
      items: [],
    },
    {
      title: "Lentils & Spices",
      categorySlugs: [
        "lentils-beans",
        "lentils",
        "spices-masala",
        "spices",
        "oil-ghee",
      ],
      items: [],
    },
    {
      title: "Snacks & Drinks",
      categorySlugs: [
        "snacks",
        "drinks",
        "noodles",
        "biscuits-cookies",
        "biscuits",
        "confectionery",
        "dairy",
      ],
      items: [],
    },
    {
      title: "About",
      items: [
        {
          title: "Our Store",
          href: "/about",
          description: "Who we are and where to find us",
        },
        {
          title: "Contact Us",
          href: "/contact",
          description: "Get in touch with our team",
        },
      ],
    },
  ],
  footerNav: [
    {
      title: "Shop",
      items: [
        {
          title: "Rice & Grains",
          href: "/products/rice-grains",
          description: "",
        },
        {
          title: "Lentils & Beans",
          href: "/products/lentils-beans",
          description: "",
        },
        { title: "Spices & Masala", href: "/products/spices", description: "" },
        { title: "Oil & Ghee", href: "/products/oil-ghee", description: "" },
        { title: "Noodles", href: "/products/noodles", description: "" },
        {
          title: "Biscuits & Cookies",
          href: "/products/biscuits",
          description: "",
        },
        { title: "Dairy", href: "/products/dairy", description: "" },
      ],
    },
    {
      title: "Company",
      items: [
        { title: "About Us", href: "/about", description: "" },
        { title: "Contact", href: "/contact", description: "" },
      ],
    },
    {
      title: "Legal",
      items: [
        { title: "Privacy Policy", href: "/privacy", description: "" },
        { title: "Terms of Service", href: "/terms", description: "" },
      ],
    },
  ],
};

export function getNavigationItems(
  categories: {
    id: string;
    name: string;
    slug?: string;
  }[]
): NavGroup[] {
  const groceries: NavGroup = {
    title: "Groceries",
    items: [
      {
        title: "All groceries",
        href: "/search",
        description: "",
      },
    ],
  };

  //we copy the items so we can add categories without changing the config
  const groups: NavGroup[] = siteConfig.mainNav.map(({ title, items }) => ({
    title,
    items: [...items],
  }));

  for (const category of categories) {
    const index = siteConfig.mainNav.findIndex((group) =>
      group.categorySlugs?.includes(category.slug ?? "")
    );

    //we still show new categories that have not been grouped yet
    const group = groups[index] ?? groceries;

    group.items.push({
      title: category.name,
      href: `/search?categoryId=${encodeURIComponent(category.id)}`,
      description: "",
    });
  }

  //if there are no items in a group, we do not display that group
  return [groceries, ...groups.filter((group) => group.items.length > 0)];
}

export type SiteConfig = typeof siteConfig;
export type NavItem = { title: string; href: string; description: string };
export type NavGroup = { title: string; items: NavItem[] };
