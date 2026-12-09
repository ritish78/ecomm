import { z } from "zod";
import { PRODUCT_WEIGHT } from "../config/product";

export const filterProductSchema = z
  .object({
    keyword: z.string().optional(),
    storeId: z.string().optional(),
    categoryId: z.uuid().optional(),
    brandId: z.uuid().optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    inStock: z.enum(["true", "false"]).optional(), //using enum of "true" and "false" instead of true/false because JS treats Boolean("false") as true
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(12),
    sort: z
      .enum(["relevant", "price_asc", "price_desc", "name_asc", "name_desc", "newest", "oldest"])
      .default("relevant"),
  })
  .refine(
    ({ minPrice, maxPrice }) => minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    {
      path: ["maxPrice"],
      error: "Maximum price must be greater than the minimum price!",
    },
  );

export const createProductVariantSchema = z.object({
  weight: z.string().min(1, { error: "Please enter a valid weight!" }),
  unit: z.enum(Object.values(PRODUCT_WEIGHT), { error: "Please enter a valid product weight!" }),
  price: z
    .string()
    .min(1)
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Please enter a valid product price!" }),
  stock: z.number().int().min(0).optional(),
  sku: z.string().max(100).optional(),
});

export const createProductSchema = z.object({
  name: z.string().min(1, { error: "Please enter the name of product!" }),
  description: z.string().optional(),
  brandId: z.uuid({ error: "Please enter a valid brand uuid!" }),
  categoryId: z.uuid({ error: "Please enter a valid category uuid!" }),
  variants: z
    .array(createProductVariantSchema)
    .min(1, { error: "Please enter atleast one variant of the product!" }),
});

export const updateProductSchema = z
  .object({
    name: z.string().min(1, { error: "Please enter the name of the product" }).optional(),
    description: z.string().optional(),
    brandId: z.uuid({ error: "Please enter a valid brand uuid!" }).optional(),
    categoryId: z.uuid({ error: "Please enter a valid category uuid!" }).optional(),
  })
  .strict()
  .refine((productInfo) => Object.values(productInfo).some((value) => value !== undefined), {
    error: "Please provide atleast one field to update!",
  });

export type FilterProductInput = z.infer<typeof filterProductSchema>;
export type CreateProductVariantInput = z.infer<typeof createProductVariantSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
