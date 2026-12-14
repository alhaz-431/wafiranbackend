import { randomBytes } from "crypto";

// বাংলা অক্ষর ও স্বরচিহ্নসহ slug বানায়
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "item";

// প্রোডাক্টের জন্য: নাম + ছোট random কোড (duplicate এড়াতে)
export const uniqueSlug = (text: string) => `${slugify(text)}-${randomBytes(3).toString("hex")}`;
