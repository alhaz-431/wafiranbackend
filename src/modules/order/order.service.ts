import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { buildMeta } from "../../utils/pagination";
import {
  AdminOrderQuery,
  CreateOrderInput,
  UpdateOrderInput,
} from "./order.validation";

type Tx = Prisma.TransactionClient;

const DELIVERY_FEE_MYMENSINGH = 60;
const DELIVERY_FEE_OUTSIDE = 120;

const calcDeliveryFee = (district?: string | null) =>
  district && /mymensingh|ময়মনসিংহ/i.test(district)
    ? DELIVERY_FEE_MYMENSINGH
    : DELIVERY_FEE_OUTSIDE;

const round = (n: number) => Math.round(n * 100) / 100;

type Line = {
  productId: string;
  quantity: number;
  originalPrice?: number;
  unitPrice?: number;
  size?: string;
  color?: string;
};

const mergeItems = (items: Line[]): Line[] => {
  const map = new Map<string, Line>();
  for (const i of items) {
    const prev = map.get(i.productId);
    if (!prev) {
      map.set(i.productId, { ...i });
    } else {
      map.set(i.productId, {
        ...prev,
        quantity: prev.quantity + i.quantity,
        originalPrice: i.originalPrice ?? prev.originalPrice,
        unitPrice: i.unitPrice ?? prev.unitPrice,
        size: i.size ?? prev.size,
        color: i.color ?? prev.color,
      });
    }
  }
  return [...map.values()];
};

const reserveItems = async (tx: Tx, items: Line[]) => {
  const merged = mergeItems(items);
  const products = await tx.product.findMany({
    where: { id: { in: merged.map((i) => i.productId) }, isActive: true },
  });
  if (products.length !== merged.length) {
    throw new AppError(
      400,
      "একটি বা একাধিক প্রোডাক্ট পাওয়া যায়নি বা বিক্রি বন্ধ আছে"
    );
  }

  const byId = new Map(products.map((p) => [p.id, p]));
  const lines: Array<{
    productId: string;
    name: string;
    price: number;
    costPrice: number;
    quantity: number;
  }> = [];

  for (const item of merged) {
    const p = byId.get(item.productId)!;
    const { count } = await tx.product.updateMany({
      where: { id: p.id, stock: { gte: item.quantity } },
      data: { stock: { decrement: item.quantity } },
    });
    if (count === 0) {
      throw new AppError(400, `"${p.name}" এর স্টক যথেষ্ট নেই`);
    }

    const dbBasePrice = Number(p.discountPrice ?? p.price);
    const requestedUnit = Number(item.unitPrice);
    const validOfferPrice =
      !Number.isNaN(requestedUnit) &&
      requestedUnit > 0 &&
      requestedUnit <= Number(p.price)
        ? round(requestedUnit)
        : dbBasePrice;

    lines.push({
      productId: p.id,
      name: p.name,
      price: validOfferPrice,
      costPrice: p.costPrice,
      quantity: item.quantity,
    });
  }
  return lines;
};

const restoreStock = async (tx: Tx, orderId: string) => {
  const items = await tx.orderItem.findMany({ where: { orderId } });
  for (const i of items) {
    await tx.product.update({
      where: { id: i.productId },
      data: { stock: { increment: i.quantity } },
    });
  }
};

const reReserveOrderStock = async (tx: Tx, orderId: string) => {
  const items = await tx.orderItem.findMany({ where: { orderId } });
  for (const i of items) {
    const { count } = await tx.product.updateMany({
      where: { id: i.productId, stock: { gte: i.quantity } },
      data: { stock: { decrement: i.quantity } },
    });
    if (count === 0) {
      throw new AppError(400, "অর্ডারটি পুনরায় সক্রিয় করার মতো যথেষ্ট স্টক নেই");
    }
  }
};

const TX_OPTIONS = { timeout: 15000 };

// ---------- Customer / Guest ----------

export const create = (
  userId: string | null | undefined,
  input: CreateOrderInput
) =>
  prisma.$transaction(async (tx) => {
    const {
      items,
      deliveryZone: _deliveryZone,
      paymentMethod: _paymentMethod,
      subtotal: _subtotal,
      deliveryCharge: _deliveryCharge,
      discountAmount: _discountAmount,
      totalAmount: _totalAmount,
      ...fields
    } = input;

    const lines = await reserveItems(tx, items);
    const subtotal = round(
      lines.reduce((s, l) => s + l.price * l.quantity, 0)
    );
    const deliveryFee = calcDeliveryFee(fields.district);

    return tx.order.create({
      data: {
        ...fields,
        userId: userId ?? null,
        deliveryFee,
        total: round(subtotal + deliveryFee),
        items: { create: lines },
      },
      include: { items: true },
    });
  }, TX_OPTIONS);

export const listMine = (userId: string) =>
  prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

export const getMine = async (userId: string, id: string) => {
  const order = await prisma.order.findFirst({
    where: { id, userId },
    include: { items: true },
  });
  if (!order) throw new AppError(404, "অর্ডার পাওয়া যায়নি");
  return order;
};

export const updateMine = async (
  userId: string,
  id: string,
  input: UpdateOrderInput
) => {
  const order = await prisma.order.findFirst({ where: { id, userId } });
  if (!order) throw new AppError(404, "অর্ডার পাওয়া যায়নি");
  if (order.status !== "PENDING") {
    throw new AppError(400, "অর্ডার কনফার্ম হয়ে গেছে, এখন এডিট করা যাবে না");
  }

  return prisma.$transaction(async (tx) => {
    const { items, ...fields } = input;

    if (items) {
      await restoreStock(tx, id);
      await tx.orderItem.deleteMany({ where: { orderId: id } });
      const lines = await reserveItems(tx, items);
      await tx.orderItem.createMany({
        data: lines.map((l) => ({ ...l, orderId: id })),
      });
    }

    const current = await tx.orderItem.findMany({ where: { orderId: id } });
    const subtotal = round(
      current.reduce((s, i) => s + i.price * i.quantity, 0)
    );
    const deliveryFee = calcDeliveryFee(fields.district ?? order.district);

    return tx.order.update({
      where: { id },
      data: { ...fields, deliveryFee, total: round(subtotal + deliveryFee) },
      include: { items: true },
    });
  }, TX_OPTIONS);
};

export const cancelMine = async (userId: string, id: string) => {
  const order = await prisma.order.findFirst({ where: { id, userId } });
  if (!order) throw new AppError(404, "অর্ডার পাওয়া যায়নি");
  if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
    throw new AppError(400, "এই অবস্থায় অর্ডার বাতিল করা যাবে না");
  }

  return prisma.$transaction(async (tx) => {
    await restoreStock(tx, id);
    return tx.order.update({
      where: { id },
      data: { status: "CANCELLED" },
      include: { items: true },
    });
  }, TX_OPTIONS);
};

// ---------- Admin ----------

export const adminList = async (q: AdminOrderQuery, storeId?: string) => {
  const where: Prisma.OrderWhereInput = {};

  if (storeId) where.storeId = storeId;
  if (q.status) where.status = q.status;
  if (q.from || q.to) where.createdAt = { gte: q.from, lte: q.to };
  if (q.search) {
    const or: Prisma.OrderWhereInput[] = [
      { customerName: { contains: q.search, mode: "insensitive" } },
      { phone: { contains: q.search } },
    ];
    if (/^\d{1,9}$/.test(q.search)) or.push({ orderNo: Number(q.search) });
    where.OR = or;
  }

  const [data, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: {
        items: true,
        user: { select: { id: true, name: true, phone: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { data, meta: buildMeta(q.page, q.limit, total) };
};

export const adminGet = async (id: string, storeId?: string) => {
  const order = await prisma.order.findFirst({
    where: { id, ...(storeId ? { storeId } : {}) },
    include: {
      items: true,
      user: { select: { id: true, name: true, phone: true } },
    },
  });
  if (!order) throw new AppError(404, "অর্ডার পাওয়া যায়নি");
  return order;
};

export const adminUpdateStatus = async (id: string, status: OrderStatus) => {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new AppError(404, "অর্ডার পাওয়া যায়নি");

  const prevStatus = order.status;
  if (prevStatus === status) {
    return prisma.order.findUnique({ where: { id }, include: { items: true } });
  }

  return prisma.$transaction(async (tx) => {
    if (status === "CANCELLED" && prevStatus !== "CANCELLED") {
      await restoreStock(tx, id);
    } else if (prevStatus === "CANCELLED" && status !== "CANCELLED") {
      await reReserveOrderStock(tx, id);
    }

    return tx.order.update({
      where: { id },
      data: { status },
      include: { items: true },
    });
  }, TX_OPTIONS);
};

export const adminDelete = async (id: string) => {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new AppError(404, "অর্ডার পাওয়া যায়নি");

  return prisma.$transaction(async (tx) => {
    if (order.status !== "CANCELLED") {
      await restoreStock(tx, id);
    }
    await tx.orderItem.deleteMany({ where: { orderId: id } });
    return tx.order.delete({ where: { id } });
  }, TX_OPTIONS);
};

// ---------- Public Order Tracking (No Login Required) ----------
export const trackPublic = async (rawCode?: string, rawPhone?: string) => {
  const code = (rawCode || "").trim();
  const phoneDigits = (rawPhone || "").replace(/\D/g, "");
  const normalizedPhone =
    phoneDigits.startsWith("880") && phoneDigits.length === 13
      ? phoneDigits.slice(2)
      : phoneDigits;

  const or: Prisma.OrderWhereInput[] = [];

  if (code) {
    const wrMatch = code.match(/^(?:WR-?)?0*(\d+)$/i);
    if (wrMatch) {
      or.push({ orderNo: Number(wrMatch[1]) });
    }
    or.push({ id: code });
  }

  if (normalizedPhone && /^01[3-9]\d{8}$/.test(normalizedPhone)) {
    or.push({ phone: normalizedPhone });
  }

  if (or.length === 0) {
    return [];
  }

  return prisma.order.findMany({
    where: { OR: or },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      orderNo: true,
      status: true,
      deliveryFee: true,
      total: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: {
          productId: true,
          name: true,
          price: true,
          quantity: true,
        },
      },
    },
  });
};