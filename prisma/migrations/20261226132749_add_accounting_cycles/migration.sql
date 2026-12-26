-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "accountingCycleId" TEXT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "accountingCycleId" TEXT;

-- CreateTable
CREATE TABLE "AccountingCycle" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "revenueTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "expenseTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountingCycle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Expense_accountingCycleId_idx" ON "Expense"("accountingCycleId");

-- CreateIndex
CREATE INDEX "Order_accountingCycleId_idx" ON "Order"("accountingCycleId");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_accountingCycleId_fkey" FOREIGN KEY ("accountingCycleId") REFERENCES "AccountingCycle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_accountingCycleId_fkey" FOREIGN KEY ("accountingCycleId") REFERENCES "AccountingCycle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
