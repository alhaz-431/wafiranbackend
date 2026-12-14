import { z } from "zod";

const bdPhone = z.string().regex(/^01[3-9]\d{8}$/, "সঠিক বাংলাদেশি ফোন নম্বর দিন (যেমন 01712345678)");

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "নাম কমপক্ষে ২ অক্ষর"),
    phone: bdPhone,
    email: z.string().email("সঠিক ইমেইল দিন").optional().or(z.literal("").transform(() => undefined)),
    password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষর"),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    phone: bdPhone,
    password: z.string().min(1, "পাসওয়ার্ড দিন"),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    oldPassword: z.string().min(1),
    newPassword: z.string().min(6, "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষর"),
  }),
});
