import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class AccountsService {
  async getSummary(month = "ALL", storeId?: string) {
    let dateFilter: { gte: Date; lt: Date } | undefined;

    if (month && month !== "ALL") {
      const [y, m] = month.split("-").map(Number);
      if (y && m >= 1 && m <= 12) {
        dateFilter = {
          gte: new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0)),
          lt: new Date(Date.UTC(y, m, 1, 0, 0, 0, 0)),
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
    const parsedDate = input.date ? new Date(`${input.date}T00:00:00.000Z`) : new Date();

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

  async deleteExpense(id: string, storeId?: string) {
    const existing = await prisma.expense.findFirst({
      where: { id, ...(storeId ? { storeId } : {}) },
    });
    if (!existing) return null;

    await prisma.expense.delete({ where: { id: existing.id } });
    return { id: existing.id };
  }

  async setOrderCollected(id: string, isCollected: boolean, storeId?: string) {
    const existing = await prisma.order.findFirst({
      where: { id, ...(storeId ? { storeId } : {}) },
    });
    if (!existing) return null;

    try {
      return await prisma.order.update({
        where: { id: existing.id },
        data: {
          isCollected,
          collectedAt: isCollected ? new Date() : null,
        },
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        return null;
      }
      throw err;
    }
  }
}