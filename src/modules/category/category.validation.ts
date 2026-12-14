import { z } from "zod";

export const categorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "ক্যাটাগরির নাম কমপক্ষে ২ অক্ষর"),
  }),
});
