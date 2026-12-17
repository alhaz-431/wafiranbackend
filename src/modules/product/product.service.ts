import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { buildMeta } from "../../utils/pagination";
import { uniqueSlug } from "../../utils/slugify";
import {
  BulkItem,
  CreateProductInput,
  ProductQuery,
  UpdateProductInput,
} from "./product.validation";

const listInclude = {
  category: { select: { id: true, name: true, slug: true } },
  _count: { select: { likes: true, comments: true } },
} satisfies Prisma.ProductInclude;

const ensureCategories = async (ids: Array<string | null | undefined>) => {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (!unique.length) return;
  const count = await prisma.category.count({ where: { id: { in: unique } } });
  if (count !== unique.length) throw new AppError(400, "ক্যাটাগরি পাওয়া যায়নি");
};

const assertDiscount = (price: number, discountPrice?: number | null) => {
  if (discountPrice != null && discountPrice >= price) {
    throw new AppError(400, "ছাড়ের দাম মূল দামের চেয়ে কম হতে হবে");
  }
};

// isAdmin = false হলে costPrice (কেনা দাম) কখনো বের হবে না
export const list = async (q: ProductQuery, isAdmin: boolean) => {
  const where: Prisma.ProductWhereInput = {};

  if (!isAdmin) where.isActive = true;
  else if (q.status === "active") where.isActive = true;
  else if (q.status === "inactive") where.isActive = false;

  if (q.search) {
    where.OR = [
      { name: { contains: q.search, mode: "insensitive" } },
      { description: { contains: q.search, mode: "insensitive" } },
    ];
  }
  if (q.category) {
    where.category = {
      OR: [
        { slug: q.category },
        { id: q.category },
        { name: { equals: q.category, mode: "insensitive" } },
      ],
    };
  }
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    where.price = { gte: q.minPrice, lte: q.maxPrice };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[];
  if (q.sort === "price_asc") orderBy = [{ price: "asc" }];
  else if (q.sort === "price_desc") orderBy = [{ price: "desc" }];
  else if (q.sort === "popular") {
    orderBy = [{ likes: { _count: "desc" } }, { views: "desc" }];
  } else {
    orderBy = [{ createdAt: "desc" }];
  }

  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: listInclude,
      omit: isAdmin ? undefined : { costPrice: true },
    }),
    prisma.product.count({ where }),
  ]);

  return { data, meta: buildMeta(q.page, q.limit, total) };
};

export const getOne = async (idOrSlug: string) => {
  const product = await prisma.product.findFirst({
    where: { isActive: true, OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: listInclude,
    omit: { costPrice: true },
  });
  if (!product) throw new AppError(404, "প্রোডাক্ট পাওয়া যায়নি");

  // view গোনা (ব্যর্থ হলেও পেজ দেখাবে)
  prisma.product
    .update({ where: { id: product.id }, data: { views: { increment: 1 } } })
    .catch(() => {});
  return product;
};

export const create = async (data: CreateProductInput) => {
  await ensureCategories([data.categoryId]);
  return prisma.product.create({
    data: { ...data, slug: uniqueSlug(data.name) },
    include: listInclude,
  });
};

export const bulkCreate = async (products: CreateProductInput[]) => {
  await ensureCategories(products.map((p) => p.categoryId));
  const result = await prisma.product.createMany({
    data: products.map((p) => ({ ...p, slug: uniqueSlug(p.name) })),
  });
  return { created: result.count };
};

export const update = async (id: string, data: UpdateProductInput) => {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, "প্রোডাক্ট পাওয়া যায়নি");

  const price = data.price ?? existing.price;
  const discountPrice =
    data.discountPrice === undefined ? existing.discountPrice : data.discountPrice;
  assertDiscount(price, discountPrice);
  await ensureCategories([data.categoryId]);

  return prisma.product.update({
    where: { id },
    data,
    include: listInclude,
  });
};

// একসাথে ১৫-২০ (সর্বোচ্চ ৫০) প্রোডাক্ট আপডেট। একটাও ভুল হলে কোনোটাই আপডেট হবে না।
export const bulkUpdate = async (items: BulkItem[]) => {
  const ids = items.map((i) => i.id);
  if (new Set(ids).size !== ids.length) {
    throw new AppError(400, "একই প্রোডাক্ট একাধিকবার দেওয়া হয়েছে");
  }

  await ensureCategories(items.map((i) => i.categoryId));

  const existing = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, price: true, discountPrice: true },
  });
  if (existing.length !== ids.length) {
    throw new AppError(404, "কিছু প্রোডাক্ট পাওয়া যায়নি");
  }

  const byId = new Map(existing.map((p) => [p.id, p]));
  for (const item of items) {
    const old = byId.get(item.id)!;
    assertDiscount(
      item.price ?? old.price,
      item.discountPrice === undefined ? old.discountPrice : item.discountPrice
    );
  }

  await prisma.$transaction(
    items.map(({ id, ...data }) => prisma.product.update({ where: { id }, data }))
  );
  return { updated: items.length };
};

// অর্ডার হয়ে যাওয়া প্রোডাক্ট মুছলে হিসাব নষ্ট হয়, তাই শুধু লুকিয়ে ফেলা হয়
export const remove = async (id: string) => {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new AppError(404, "প্রোডাক্ট পাওয়া যায়নি");

  const orderCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderCount > 0) {
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    return { softDeleted: true };
  }

  await prisma.product.delete({ where: { id } });
  return { softDeleted: false };
};