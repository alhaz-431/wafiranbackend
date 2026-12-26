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
          accountingCycleId: null,
          ...(storeId ? { storeId } : {}),
          ...(dateFilter ? { collectedAt: dateFilter } : {}),
        },
        orderBy: { collectedAt: "desc" },
      }),
      prisma.expense.findMany({
        where: {
          accountingCycleId: null,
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
    const parsedDate = input.date
      ? new Date(`${input.date}T00:00:00.000Z`)
      : new Date();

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

  async listAccountingCycles(storeId?: string) {
    const cycles = await prisma.accountingCycle.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            orders: true,
            expenses: true,
          },
        },
      },
    });

    if (!storeId) return cycles;

    return cycles.map((cycle) => cycle);
  }

  async closeAccountingCycle(input: {
    name?: string;
    note?: string;
    resetCollected?: boolean;
    storeId?: string;
  }) {
    const resetCollected = input.resetCollected !== false;
    const storeFilter = input.storeId ? { storeId: input.storeId } : {};

    const [collectedOrders, expenses] = await Promise.all([
      prisma.order.findMany({
        where: {
          isCollected: true,
          accountingCycleId: null,
          ...storeFilter,
        },
        select: { id: true, total: true },
      }),
      prisma.expense.findMany({
        where: {
          accountingCycleId: null,
          ...storeFilter,
        },
        select: { id: true, amount: true },
      }),
    ]);

    const revenueTotal = collectedOrders.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0
    );
    const expenseTotal = expenses.reduce(
      (sum, e) => sum + Number(e.amount || 0),
      0
    );
    const netTotal = revenueTotal - expenseTotal;

    const cycleName =
      input.name && input.name.trim()
        ? input.name.trim()
        : `Cycle ${new Date().toISOString().slice(0, 10)}`;

    return prisma.$transaction(async (tx) => {
      const createdCycle = await tx.accountingCycle.create({
        data: {
          name: cycleName,
          note: input.note?.trim() || null,
          closedAt: new Date(),
          isActive: false,
          revenueTotal,
          expenseTotal,
          netTotal,
        },
      });

      if (collectedOrders.length > 0) {
        await tx.order.updateMany({
          where: { id: { in: collectedOrders.map((o) => o.id) } },
          data: {
            accountingCycleId: createdCycle.id,
            ...(resetCollected ? { isCollected: false, collectedAt: null } : {}),
          },
        });
      }

      if (expenses.length > 0) {
        await tx.expense.updateMany({
          where: { id: { in: expenses.map((e) => e.id) } },
          data: { accountingCycleId: createdCycle.id },
        });
      }

      return createdCycle;
    });
  }

  async deleteAccountingCycle(id: string, deleteEntries = false) {
    const existing = await prisma.accountingCycle.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) return null;

    await prisma.$transaction(async (tx) => {
      if (deleteEntries) {
        await tx.expense.deleteMany({ where: { accountingCycleId: id } });
      } else {
        await tx.expense.updateMany({
          where: { accountingCycleId: id },
          data: { accountingCycleId: null },
        });
        await tx.order.updateMany({
          where: { accountingCycleId: id },
          data: { accountingCycleId: null },
        });
      }

      await tx.accountingCycle.delete({ where: { id } });
    });

    return { id: existing.id };
  }
}