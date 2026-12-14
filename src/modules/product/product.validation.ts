import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

const productFields = {
  name: z.string().trim().min(2, "প্রোডাক্টের নাম কমপক্ষে ২ অক্ষর"),
  description: z.string().trim().min(1, "বিবরণ দিন"),
  price: z.number().positive("দাম ০ এর বেশি হতে হবে"),
  discountPrice: z.number().positive().nullable().optional(),
  costPrice: z.number().min(0).optional(),
  stock: z.number().int().min(0).optional(),
  images: z.array(z.string().url("সঠিক ছবির লিংক দিন")).max(8).optional(),
  isActive: z.boolean().optional(),
  categoryId: z.string().nullable().optional(),
};

const createProduct = z.object(productFields).refine(
  (d) => d.discountPrice == null || d.discountPrice < d.price,
  { message: "ছাড়ের দাম মূল দামের চেয়ে কম হতে হবে", path: ["discountPrice"] },
);
const updateProduct = z.object(productFields).partial();
const bulkItem = z.object({ id: z.string().min(1) }).merge(updateProduct);

export const createProductSchema = z.object({ body: createProduct });
export const updateProductSchema = z.object({ body: updateProduct });
export const bulkCreateSchema = z.object({
  body: z.object({ products: z.array(createProduct).min(1).max(200) }),
});
export const bulkUpdateSchema = z.object({
  body: z.object({ items: z.array(bulkItem).min(1).max(50) }),
});

export const productQuerySchema = paginationSchema.extend({
  search: z.string().trim().optional(),
  category: z.string().optional(), // category slug বা id
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "popular"]).default("newest"),
  status: z.enum(["active", "inactive", "all"]).optional(), // শুধু admin এর জন্য
});

export type CreateProductInput = z.infer<typeof createProduct>;
export type UpdateProductInput = z.infer<typeof updateProduct>;
export type BulkItem = z.infer<typeof bulkItem>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
