export default function getOrderPaths(storeId?: string) {
  if (storeId) {
    return {
      apiPath: `/api/v1/stores/${encodeURIComponent(storeId)}/orders`,
      pagePath: "/store/orders",
    };
  }

  return {
    apiPath: "/api/v1/orders",
    pagePath: "/orders",
  };
}
