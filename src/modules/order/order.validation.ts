import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

const bdPhone = z
  .string()
  .trim()
  .transform((val) => {
    const digits = val.replace(/\D/g, "");
    if (digits.startsWith("880") && digits.length === 13) {
      return digits.slice(2);
    }
    return digits;
  })
  .pipe(
    z
      .string()
      .regex(
        /^01[3-9]\d{8}$/,
        "সঠিক বাংলাদেশি ফোন নম্বর দিন (যেমন 01712345678)"
      )
  );

const orderItems = z
  .array(
    z.object({
      productId: z.string().trim().min(1, "প্রোডাক্ট আইডি আবশ্যক"),
      quantity: z.coerce
        .number()
        .int()
        .min(1, "কমপক্ষে ১টা")
        .max(100, "সর্বোচ্চ ১০০টা"),
      originalPrice: z.coerce.number().min(0).optional(),
      unitPrice: z.coerce.number().min(0).optional(),
      size: z.string().trim().max(40).optional(),
      color: z.string().trim().max(40).optional(),
    })
  )
  .min(1, "কমপক্ষে ১টা প্রোডাক্ট দিন")
  .max(50, "একসাথে সর্বোচ্চ ৫০টি আইটেম অর্ডার করা যাবে");

const createOrder = z.object({
  customerName: z.string().trim().min(2, "নাম দিন"),
  phone: bdPhone,
  address: z.string().trim().min(5, "পূর্ণ ঠিকানা দিন"),
  district: z.string().trim().min(2, "জেলা দিন"),
  deliveryZone: z
    .enum(["INSIDE_MYMENSINGH", "OUTSIDE_MYMENSINGH"])
    .optional(),
  paymentMethod: z.string().trim().max(30).optional(),
  subtotal: z.coerce.number().min(0).optional(),
  deliveryCharge: z.coerce.number().min(0).optional(),
  discountAmount: z.coerce.number().min(0).optional(),
  totalAmount: z.coerce.number().min(0).optional(),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  items: orderItems,
});

const updateOrder = z.object({
  customerName: z.string().trim().min(2).optional(),
  phone: bdPhone.optional(),
  address: z.string().trim().min(5).optional(),
  district: z.string().trim().min(2).optional(),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  items: orderItems.optional(),
});

const statuses = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export const createOrderSchema = z.object({ body: createOrder });
export const updateOrderSchema = z.object({ body: updateOrder });
export const updateStatusSchema = z.object({
  body: z.object({ status: z.enum(statuses) }),
});

export const adminOrderQuerySchema = paginationSchema.extend({
  status: z.enum(statuses).optional(),
  search: z.string().trim().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrder>;
export type UpdateOrderInput = z.infer<typeof updateOrder>;
export type AdminOrderQuery = z.infer<typeof adminOrderQuerySchema>;