import { Request, Response } from "express";
import { prisma } from "../../lib/prisma";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AppError } from "../../utils/AppError";

export const getDashboardSummary = catchAsync(async (_req: Request, res: Response) => {
  const [products, orders, expenses, investments, totalVisits, usersCount] = await Promise.all([
    prisma.product.findMany({ select: { costPrice: true, stock: true, name: true, views: true } }),
    prisma.order.findMany({
      where: { status: { not: "CANCELLED" } },
      include: { items: true },
    }),
    prisma.expense.findMany({ orderBy: { date: "desc" } }),
    prisma.investment.findMany({ orderBy: { date: "desc" } }),
    prisma.visit.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
  ]);

  const directInvestment = investments.reduce((sum, i) => sum + i.amount, 0);
  const stockValue = products.reduce((sum, p) => sum + p.costPrice * p.stock, 0);
  const totalInvestment = directInvestment + stockValue;

  const totalSales = orders.reduce((sum, o) => sum + o.total, 0);
  let totalSoldQuantity = 0;
  const productSalesMap: Record<string, { name: string; qty: number; revenue: number }> = {};

  for (const order of orders) {
    for (const item of order.items) {
      totalSoldQuantity += item.quantity;
      if (!productSalesMap[item.productId]) {
        productSalesMap[item.productId] = { name: item.name, qty: 0, revenue: 0 };
      }
      productSalesMap[item.productId].qty += item.quantity;
      productSalesMap[item.productId].revenue += item.price * item.quantity;
    }
  }

  const topSellingProducts = Object.values(productSalesMap).sort((a, b) => b.qty - a.qty);
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netCashInHand = totalSales - totalExpense;

  sendResponse(res, 200, "অ্যাডমিন সামারি", {
    totalInvestment,
    directInvestment,
    stockValue,
    totalSales,
    totalSoldQuantity,
    totalOrders: orders.length,
    totalExpense,
    netCashInHand,
    totalVisits,
    customersCount: usersCount,
    topSellingProducts,
    expenses,
    investments,
  });
});

export const addInvestment = catchAsync(async (req: Request, res: Response) => {
  const { title, amount, date } = req.body;
  if (!title || amount === undefined) throw new AppError(400, "ইনভেস্টের বিবরণ ও পরিমাণ দিন");

  const item = await prisma.investment.create({
    data: {
      title: String(title).trim(),
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
    },
  });
  sendResponse(res, 201, "ইনভেস্ট যুক্ত হয়েছে", item);
});

export const addExpense = catchAsync(async (req: Request, res: Response) => {
  const { title, amount, category, date } = req.body;
  if (!title || amount === undefined) throw new AppError(400, "খরচের বিবরণ ও পরিমাণ দিন");

  const expense = await prisma.expense.create({
    data: {
      title: String(title).trim(),
      amount: Number(amount),
      category: category ? String(category).trim() : "General",
      date: date ? new Date(date) : new Date(),
    },
  });
  sendResponse(res, 201, "প্রতিদিনের খরচ যুক্ত হয়েছে", expense);
});

export const listUsers = catchAsync(async (_req: Request, res: Response) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      _count: { select: { orders: true } },
    },
  });
  sendResponse(res, 200, "ইউজার লিস্ট", users);
});

export const updateUserStatus = catchAsync(async (req: Request, res: Response) => {
  const { status } = req.body;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { status },
    select: { id: true, name: true, phone: true, status: true },
  });
  sendResponse(res, 200, "ইউজার স্ট্যাটাস আপডেট হয়েছে", user);
});

export const deleteUser = catchAsync(async (req: Request, res: Response) => {
  await prisma.user.delete({ where: { id: req.params.id } });
  sendResponse(res, 200, "ইউজার ডিলিট হয়েছে");
});

export const upsertSiteSetting = catchAsync(async (req: Request, res: Response) => {
  const { key, value } = req.body;
  if (!key) throw new AppError(400, "setting key দিন");

  const setting = await prisma.siteSetting.upsert({
    where: { key: String(key) },
    update: { value },
    create: { key: String(key), value },
  });
  sendResponse(res, 200, "সাইট সেটিং আপডেট হয়েছে", setting);
});

export const getAllSiteSettings = catchAsync(async (_req: Request, res: Response) => {
  const settings = await prisma.siteSetting.findMany();
  sendResponse(res, 200, "সাইট সেটিংসমূহ", settings);
});

export const createBanner = catchAsync(async (req: Request, res: Response) => {
  const banner = await prisma.banner.create({ data: req.body });
  sendResponse(res, 201, "ব্যানার যুক্ত হয়েছে", banner);
});

export const listBanners = catchAsync(async (_req: Request, res: Response) => {
  const banners = await prisma.banner.findMany({ orderBy: { sortOrder: "asc" } });
  sendResponse(res, 200, "ব্যানার লিস্ট", banners);
});

export const createMarquee = catchAsync(async (req: Request, res: Response) => {
  const item = await prisma.marqueeItem.create({ data: req.body });
  sendResponse(res, 201, "Marquee যুক্ত হয়েছে", item);
});

export const listMarquee = catchAsync(async (_req: Request, res: Response) => {
  const items = await prisma.marqueeItem.findMany({ orderBy: { sortOrder: "asc" } });
  sendResponse(res, 200, "Marquee লিস্ট", items);
});

export const trackVisit = catchAsync(async (req: Request, res: Response) => {
  const { path, productId, visitorId } = req.body;
  await prisma.visit.create({
    data: {
      path: String(path || "/"),
      productId: productId || null,
      visitorId: String(visitorId || "anon"),
    },
  });
  sendResponse(res, 201, "Visit logged");
});

export const aiChat = catchAsync(async (req: Request, res: Response) => {
  const { sessionId, message } = req.body;
  const text = String(message || "").trim();
  if (!text) throw new AppError(400, "মেসেজ দিন");

  const sid = String(sessionId || "guest-session");
  await prisma.chatMessage.create({ data: { sessionId: sid, role: "user", text } });

  const products = await prisma.product.findMany({
    where: { isActive: true, name: { contains: text, mode: "insensitive" } },
    take: 3,
  });

  let reply =
    "আসসালামু আলাইকুম! Wafi Ran-এ আপনাকে স্বাগতম। যেকোনো পণ্যের নাম লিখে খুঁজতে পারেন অথবা সরাসরি Cash on Delivery-তে অর্ডার করতে পারেন।";

  if (products.length > 0) {
    reply =
      "পাওয়া পণ্যসমূহ:\n" +
      products.map((p) => `• ${p.name} — ৳${p.discountPrice ?? p.price} (Stock: ${p.stock})`).join("\n");
  } else if (text.includes("ডেলিভারি") || text.includes("charge")) {
    reply = "হোম ডেলিভারি চার্জ সাধারণত ৬০ টাকা (লোকেশনভেদে ভিন্ন হতে পারে) এবং Cash on Delivery সুবিধা আছে।";
  }

  await prisma.chatMessage.create({ data: { sessionId: sid, role: "assistant", text: reply } });
  sendResponse(res, 200, "AI Reply", { reply, sessionId: sid });
});