import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

const bdPhone = z.string().regex(/^01[3-9]\d{8}$/, "সঠিক বাংলাদেশি ফোন নম্বর দিন (যেমন 01712345678)");

const orderItems = z
  .array(
    z.object({
      productId: z.string().min(1),
      quantity: z.number().int().min(1, "কমপক্ষে ১টা").max(100),
    }),
  )
  .min(1, "কমপক্ষে ১টা প্রোডাক্ট দিন")
  .max(50);

const createOrder = z.object({
  customerName: z.string().trim().min(2, "নাম দিন"),
  phone: bdPhone,
  address: z.string().trim().min(5, "পূর্ণ ঠিকানা দিন"),
  district: z.string().trim().min(2, "জেলা দিন"),
  note: z.string().trim().max(500).optional(),
  items: orderItems,
});

const updateOrder = z.object({
  customerName: z.string().trim().min(2).optional(),
  phone: bdPhone.optional(),
  address: z.string().trim().min(5).optional(),
  district: z.string().trim().min(2).optional(),
  note: z.string().trim().max(500).optional(),
  items: orderItems.optional(),
});

const statuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export const createOrderSchema = z.object({ body: createOrder });
export const updateOrderSchema = z.object({ body: updateOrder });
export const updateStatusSchema = z.object({ body: z.object({ status: z.enum(statuses) }) });

export const adminOrderQuerySchema = paginationSchema.extend({
  status: z.enum(statuses).optional(),
  search: z.string().trim().optional(), // নাম, ফোন বা order নম্বর
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrder>;
export type UpdateOrderInput = z.infer<typeof updateOrder>;
export type AdminOrderQuery = z.infer<typeof adminOrderQuerySchema>;
