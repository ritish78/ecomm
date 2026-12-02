import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { requirePermission } from "../middleware/requirePermission";
import {
  addMembersController,
  createProductListingController,
  createStoreController,
  deleteProductListingController,
  deleteStoreController,
  getAllMembersOfStoreController,
  getAllProductsOfStoreController,
  getAllRolesOfStoreController,
  getAllRolesWithPermissionOfStoreController,
  getPermissionOfRoleController,
  getStoreByIdOrSlugController,
  removeUserFromStoreController,
  updateProductListingController,
  updateStoreController,
} from "../controller/store.controller";
import {
  assignMemberRoleController,
  createRoleController,
  deleteRoleController,
  getStorePermissionCatalogController,
  updateNameOfRoleController,
  updateRolePermissionController,
} from "../controller/role.controller";
import {
  addProductVariantController,
  createProductVariantStockAdjustmentController,
  getProductHistoryController,
  getProductVariantHistoryController,
  getProductVariantsForManagementController,
  updateProductVariantController,
  updateProductVariantPriceController,
} from "../controller/product.controller";
import {
  getStoreShippingQuoteController,
  getStoreShippingSettingsController,
  getStoreShippingSettingsForManagementController,
  updateProductVariantShippingFeeController,
  updateStoreShippingSettingsController,
} from "../controller/shipping.controller";
import {
  getStoreOrderByIdController,
  getStoreOrdersController,
  startProcessingOrderController,
} from "../controller/order.controller";

const router = Router();

router.post("/", authenticate, createStoreController);

router.get("/:identifier", getStoreByIdOrSlugController);
router.patch("/:storeId", authenticate, requirePermission("store:edit"), updateStoreController);
router.delete("/:storeId", authenticate, requirePermission("store:remove"), deleteStoreController);
router.get("/:storeId/products", getAllProductsOfStoreController);
router.get("/:storeId/roles", authenticate, getAllRolesOfStoreController);
router.get("/:storeId/roles-permissions", authenticate, getAllRolesWithPermissionOfStoreController);
router.get("/:storeId/roles/:roleId/permission", authenticate, getPermissionOfRoleController);
router.get("/:storeId/members", authenticate, getAllMembersOfStoreController);

router.post(
  "/:storeId/products",
  authenticate,
  requirePermission("product:create"),
  createProductListingController,
);

router.patch(
  "/:storeId/products/:productId",
  authenticate,
  requirePermission("product:edit"),
  updateProductListingController,
);

router.post("/:storeId/members", authenticate, requirePermission("members:add"), addMembersController);
router.delete(
  "/:storeId/members/:userId",
  authenticate,
  requirePermission("members:remove"),
  removeUserFromStoreController,
);

router.get("/:storeId/permissions", authenticate, getStorePermissionCatalogController);

router.patch(
  "/:storeId/members/:userId/role",
  authenticate,
  requirePermission("roles:assign"),
  assignMemberRoleController,
);

router.post("/:storeId/roles", authenticate, requirePermission("roles:create"), createRoleController);
router.delete(
  "/:storeId/roles/:roleId",
  authenticate,
  requirePermission("roles:remove"),
  deleteRoleController,
);

router.patch(
  "/:storeId/roles/:roleId",
  authenticate,
  requirePermission("roles:update"),
  updateNameOfRoleController,
);

router.patch(
  "/:storeId/roles/:roleId/permission",
  authenticate,
  requirePermission("roles:update"),
  updateRolePermissionController,
);

router.delete(
  "/:storeId/products/:productId",
  authenticate,
  requirePermission("product:delete"),
  deleteProductListingController,
);

router.get(
  "/:storeId/products/:productId/history",
  authenticate,
  requirePermission("product:edit"),
  getProductHistoryController,
);

router.get(
  "/:storeId/products/:productId/variants",
  authenticate,
  requirePermission("product:edit"),
  getProductVariantsForManagementController,
);

router.post(
  "/:storeId/products/:productId/variants",
  authenticate,
  requirePermission("product:edit"),
  requirePermission("product_price:update"),
  requirePermission("product_stock:update"),
  addProductVariantController,
);

router.patch(
  "/:storeId/products/:productId/variants/:variantId",
  authenticate,
  requirePermission("product:edit"),
  updateProductVariantController,
);

router.get(
  "/:storeId/products/:productId/variants/:variantId/history",
  authenticate,
  requirePermission("product:edit"),
  getProductVariantHistoryController,
);

router.patch(
  "/:storeId/products/:productId/variants/:variantId/price",
  authenticate,
  requirePermission("product_price:update"),
  updateProductVariantPriceController,
);

router.post(
  "/:storeId/products/:productId/variants/:variantId/stock-adjustments",
  authenticate,
  requirePermission("product_stock:update"),
  createProductVariantStockAdjustmentController,
);

router.get("/:storeId/shipping-settings", getStoreShippingSettingsController);

router.put(
  "/:storeId/shipping-settings",
  authenticate,
  requirePermission("store:edit"),
  updateStoreShippingSettingsController,
);

router.get("/:storeId/shipping-quote", authenticate, getStoreShippingQuoteController);

router.patch(
  "/:storeId/products/:productId/variants/:variantId/shipping-fee",
  authenticate,
  requirePermission("product_price:update"),
  updateProductVariantShippingFeeController,
);

router.get(
  "/:storeId/orders",
  authenticate,
  requirePermission("store_orders:view"),
  getStoreOrdersController,
);

router.get(
  "/:storeId/orders/:orderId",
  authenticate,
  requirePermission("store_orders:view"),
  getStoreOrderByIdController,
);

router.get(
  "/:storeId/shipping-settings/management",
  authenticate,
  requirePermission("store:edit"),
  getStoreShippingSettingsForManagementController,
);

router.head("/:storeId/orders-access", authenticate, requirePermission("store_orders:view"), (_req, res) => {
  res.set("Cache-Control", "private, no-store").sendStatus(204);
});

router.patch(
  "/:storeId/orders/:orderId/start-processing",
  authenticate,
  requirePermission("store_orders:update"),
  startProcessingOrderController,
);

export default router;
