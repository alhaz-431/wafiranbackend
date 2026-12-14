import { z } from "zod";
import { paginationSchema } from "../../utils/pagination";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "তারিখ YYYY-MM-DD ফরম্যাটে দিন");

const banner = {
  title: z.string().trim().max(120).nullable().optional(),
  image: z.string().url("সঠিক ছবির লিংক দিন"),
  link: z.string().trim().max(300).nullable().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
};

const marquee = {
  text: z.string().trim().min(1).max(200),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
};

const money = {
  title: z.string().trim().min(2, "বিবরণ দিন"),
  amount: z.number().positive("টাকার পরিমাণ ০ এর বেশি হতে হবে"),
  date: z.coerce.date().optional(),
};

export const bannerUpdateSchema = z.object({ body: z.object(banner).partial() });
export const marqueeUpdateSchema = z.object({ body: z.object(marquee).partial() });
export const expenseUpdateSchema = z.object({
  body: z.object({ ...money, category: z.string().trim().min(1).optional() }).partial(),
});
export const investmentUpdateSchema = z.object({ body: z.object(money).partial() });
export const userStatusSchema = z.object({ body: z.object({ status: z.enum(["ACTIVE", "BANNED"]) }) });

export const rangeQuerySchema = paginationSchema.extend({ from: day.optional(), to: day.optional() });
export const dailyQuerySchema = z.object({ from: day.optional(), to: day.optional() });
export const userQuerySchema = paginationSchema.extend({
  search: z.string().trim().optional(),
  status: z.enum(["ACTIVE", "BANNED"]).optional(),
});
export const analyticsQuerySchema = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) });
