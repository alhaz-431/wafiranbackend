import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class AccountsService {
  async getSummary(month = "ALL", storeId?: string) {
    let dateFilter: { gte: Date; lt: Date } | undefined;

    if (month && month !== "ALL") {
      const [y, m] = month.split("-").map(Number);
      if (y && m) {
        dateFilter = {
          gte: new Date(y, m - 1, 1),
          lt: new Date(y, m, 1),
        };
      }
    }

    const [collectedOrders, expenses] = await Promise.all([
      prisma.order.findMany({
        where: {
          isCollected: true,
          ...(storeId ? { storeId } : {}),
          ...(dateFilter ? { collectedAt: dateFilter } : {}),
        },
        orderBy: { collectedAt: "desc" },
      }),
      prisma.expense.findMany({
        where: {
          ...(storeId ? { storeId } : {}),
          ...(dateFilter ? { date: dateFilter } : {}),
        },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      }),
    ]);

    return { collectedOrders, expenses };
  }

  async createExpense(input: {
    title: string;
    category?: string;
    amount: number;
    date?: string;
    storeId?: string;
  }) {
    const parsedDate = input.date ? new Date(input.date) : new Date();

    return prisma.expense.create({
      data: {
        title: input.title.trim(),
        category: (input.category || "অন্যান্য").trim(),
        amount: input.amount,
        date: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
        ...(input.storeId ? { storeId: input.storeId } : {}),
      },
    });
  }

  async deleteExpense(id: string) {
    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) return null;

    await prisma.expense.delete({ where: { id } });
    return { id };
  }

  async setOrderCollected(id: string, isCollected: boolean) {
    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) return null;

    return prisma.order.update({
      where: { id },
      data: {
        isCollected,
        collectedAt: isCollected ? new Date() : null,
      },
    });
  }
}