import { Prisma } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { buildMeta } from "../../utils/pagination";
import { sendResponse } from "../../utils/sendResponse";
import { analyticsQuerySchema, dailyQuerySchema, rangeQuerySchema, userQuerySchema } from "./adminplus.validation";

const round2 = (n: number) => Math.round(n * 100) / 100;

const range = (from?: string, to?: string) => ({
  gte: from ? new Date(`${from}T00:00:00+06:00`) : undefined,
  lte: to ? new Date(`${to}T23:59:59.999+06:00`) : undefined,
});
const dhakaDay = (d: Date) => new Date(d.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const updateBanner = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "ব্যানার আপডেট হয়েছে", await prisma.banner.update({ where: { id: req.params.id }, data: req.body }));
});
export const deleteBanner = catchAsync(async (req: Request, res: Response) => {
  await prisma.banner.delete({ where: { id: req.params.id } });
  sendResponse(res, 200, "ব্যানার মুছে ফেলা হয়েছে");
});
export const updateMarquee = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "Marquee আপডেট হয়েছে", await prisma.marqueeItem.update({ where: { id: req.params.id }, data: req.body }));
});
export const deleteMarquee = catchAsync(async (req: Request, res: Response) => {
  await prisma.marqueeItem.delete({ where: { id: req.params.id } });
  sendResponse(res, 200, "Marquee মুছে ফেলা হয়েছে");
});

export const listExpenses = catchAsync(async (req: Request, res: Response) => {
  const q = rangeQuerySchema.parse(req.query);
  const where = { date: range(q.from, q.to) };
  const [data, total, sum] = await Promise.all([
    prisma.expense.findMany({ where, orderBy: { date: "desc" }, skip: (q.page - 1) * q.limit, take: q.limit }),
    prisma.expense.count({ where }),
    prisma.expense.aggregate({ where, _sum: { amount: true } }),
  ]);
  sendResponse(res, 200, "খরচের তালিকা", data, {
    ...buildMeta(q.page, q.limit, total),
    totalAmount: round2(sum._sum.amount ?? 0),
  });
});

export const dailyExpenses = catchAsync(async (req: Request, res: Response) => {
  const q = dailyQuerySchema.parse(req.query);
  const r = range(q.from, q.to);
  if (!r.gte && !r.lte) r.gte = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const rows = await prisma.expense.findMany({ where: { date: r }, select: { amount: true, date: true } });
  const map = new Map<string, number>();
  for (const row of rows) {
    const day = dhakaDay(row.date);
    map.set(day, (map.get(day) ?? 0) + row.amount);
  }
  const days = [...map]
    .map(([day, total]) => ({ day, total: round2(total) }))
    .sort((a, b) => b.day.localeCompare(a.day));

  sendResponse(res, 200, "দৈনিক খরচ", { days, total: round2(days.reduce((s, d) => s + d.total, 0)) });
});

export const updateExpense = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "খরচ আপডেট হয়েছে", await prisma.expense.update({ where: { id: req.params.id }, data: req.body }));
});
export const deleteExpense = catchAsync(async (req: Request, res: Response) => {
  await prisma.expense.delete({ where: { id: req.params.id } });
  sendResponse(res, 200, "খরচ মুছে ফেলা হয়েছে");
});

export const listInvestments = catchAsync(async (req: Request, res: Response) => {
  const q = rangeQuerySchema.parse(req.query);
  const where = { date: range(q.from, q.to) };
  const [data, total, sum] = await Promise.all([
    prisma.investment.findMany({ where, orderBy: { date: "desc" }, skip: (q.page - 1) * q.limit, take: q.limit }),
    prisma.investment.count({ where }),
    prisma.investment.aggregate({ where, _sum: { amount: true } }),
  ]);
  sendResponse(res, 200, "ইনভেস্টমেন্ট তালিকা", data, {
    ...buildMeta(q.page, q.limit, total),
    totalAmount: round2(sum._sum.amount ?? 0),
  });
});
export const updateInvestment = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "ইনভেস্টমেন্ট আপডেট হয়েছে", await prisma.investment.update({ where: { id: req.params.id }, data: req.body }));
});
export const deleteInvestment = catchAsync(async (req: Request, res: Response) => {
  await prisma.investment.delete({ where: { id: req.params.id } });
  sendResponse(res, 200, "ইনভেস্টমেন্ট মুছে ফেলা হয়েছে");
});

const userSelect = { id: true, name: true, phone: true, email: true, status: true, createdAt: true } satisfies Prisma.UserSelect;

export const listUsers = catchAsync(async (req: Request, res: Response) => {
  const q = userQuerySchema.parse(req.query);
  const where: Prisma.UserWhereInput = { role: "CUSTOMER" };
  if (q.status) where.status = q.status;
  if (q.search) {
    where.OR = [{ name: { contains: q.search, mode: "insensitive" } }, { phone: { contains: q.search } }];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (q.page - 1) * q.limit, take: q.limit, select: userSelect }),
    prisma.user.count({ where }),
  ]);

  const stats = users.length
    ? await prisma.order.groupBy({
        by: ["userId"],
        where: { userId: { in: users.map((u) => u.id) }, status: { not: "CANCELLED" } },
        _sum: { total: true },
        _count: { _all: true },
      })
    : [];
  const byUser = new Map(stats.map((s) => [s.userId, s]));

  const data = users.map((u) => ({
    ...u,
    orders: byUser.get(u.id)?._count._all ?? 0,
    totalSpent: round2(byUser.get(u.id)?._sum.total ?? 0),
  }));
  sendResponse(res, 200, "ইউজার তালিকা", data, buildMeta(q.page, q.limit, total));
});

export const getUser = catchAsync(async (req: Request, res: Response) => {
  const user = await prisma.user.findFirst({
    where: { id: req.params.id, role: "CUSTOMER" },
    select: { ...userSelect, orders: { orderBy: { createdAt: "desc" }, include: { items: true } } },
  });
  if (!user) throw new AppError(404, "ইউজার পাওয়া যায়নি");

  const valid = user.orders.filter((o) => o.status !== "CANCELLED");
  sendResponse(res, 200, "ইউজারের বিস্তারিত", {
    ...user,
    summary: {
      orders: valid.length,
      cancelled: user.orders.length - valid.length,
      unitsBought: valid.reduce((s, o) => s + o.items.reduce((x, i) => x + i.quantity, 0), 0),
      totalSpent: round2(valid.reduce((s, o) => s + o.total, 0)),
    },
  });
});

const getCustomer = async (id: string) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, "ইউজার পাওয়া যায়নি");
  if (user.role !== "CUSTOMER") throw new AppError(400, "admin একাউন্টে এই কাজ করা যাবে না");
  return user;
};

export const setUserStatus = catchAsync(async (req: Request, res: Response) => {
  await getCustomer(req.params.id);
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { status: req.body.status }, select: userSelect });
  sendResponse(res, 200, user.status === "BANNED" ? "ইউজার ব্যান করা হয়েছে" : "ইউজারের ব্যান তোলা হয়েছে", user);
});

export const deleteUser = catchAsync(async (req: Request, res: Response) => {
  await getCustomer(req.params.id);
  await prisma.user.delete({ where: { id: req.params.id } });
  sendResponse(res, 200, "ইউজার মুছে ফেলা হয়েছে");
});

export const analytics = catchAsync(async (req: Request, res: Response) => {
  const { days } = analyticsQuerySchema.parse(req.query);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [daily, totals, top] = await Promise.all([
    prisma.$queryRaw<{ day: string; visits: number; visitors: number }[]>(Prisma.sql`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM-DD') AS day,
             COUNT(*)::int AS visits, COUNT(DISTINCT "visitorId")::int AS visitors
      FROM "Visit" WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1
    `),
    prisma.$queryRaw<{ visits: number; visitors: number }[]>(Prisma.sql`
      SELECT COUNT(*)::int AS visits, COUNT(DISTINCT "visitorId")::int AS visitors
      FROM "Visit" WHERE "createdAt" >= ${since}
    `),
    prisma.visit.groupBy({
      by: ["productId"],
      where: { productId: { not: null }, createdAt: { gte: since } },
      _count: { _all: true },
      orderBy: { _count: { productId: "desc" } },
      take: 10,
    }),
  ]);

  const ids = top.map((t) => t.productId).filter((id): id is string => !!id);
  const products = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, slug: true } });
  const byId = new Map(products.map((p) => [p.id, p]));

  sendResponse(res, 200, "ভিজিটর রিপোর্ট", {
    days,
    totalVisits: totals[0]?.visits ?? 0,
    uniqueVisitors: totals[0]?.visitors ?? 0,
    daily,
    topViewedProducts: top.map((t) => ({
      productId: t.productId,
      name: byId.get(t.productId ?? "")?.name ?? "(মুছে ফেলা প্রোডাক্ট)",
      slug: byId.get(t.productId ?? "")?.slug ?? null,
      views: t._count._all,
    })),
  });
});

export const insights = catchAsync(async (_req: Request, res: Response) => {
  const [statusGroups, districts, lowStock, delivered] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.order.groupBy({
      by: ["district"],
      where: { status: { not: "CANCELLED" } },
      _count: { _all: true },
      orderBy: { _count: { district: "desc" } },
      take: 10,
    }),
    prisma.product.findMany({
      where: { isActive: true, stock: { lte: 5 } },
      orderBy: { stock: "asc" },
      take: 20,
      select: { id: true, name: true, stock: true },
    }),
    prisma.$queryRaw<{ revenue: number; cost: number }[]>(Prisma.sql`
      SELECT COALESCE(SUM(oi."price" * oi."quantity"), 0)::float8 AS revenue,
             COALESCE(SUM(oi."costPrice" * oi."quantity"), 0)::float8 AS cost
      FROM "OrderItem" oi JOIN "Order" o ON o."id" = oi."orderId"
      WHERE o."status" = 'DELIVERED'
    `),
  ]);

  const revenue = delivered[0]?.revenue ?? 0;
  const cost = delivered[0]?.cost ?? 0;

  sendResponse(res, 200, "ইনসাইটস", {
    profit: { deliveredRevenue: round2(revenue), costOfGoods: round2(cost), grossProfit: round2(revenue - cost) },
    ordersByStatus: Object.fromEntries(statusGroups.map((g) => [g.status, g._count._all])),
    topDistricts: districts.map((d) => ({ district: d.district, orders: d._count._all })),
    lowStock,
  });
});
