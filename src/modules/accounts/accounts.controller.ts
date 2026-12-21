import { Request, Response } from "express";
import { AccountsService } from "./accounts.service";

const accountsService = new AccountsService();

export class AccountsController {
  async summary(req: Request, res: Response) {
    try {
      const month = typeof req.query.month === "string" ? req.query.month : "ALL";
      const storeId =
        typeof req.query.storeId === "string" ? req.query.storeId : undefined;

      const data = await accountsService.getSummary(month, storeId);
      return res.json({ success: true, data });
    } catch (err) {
      console.error("Accounts summary error:", err);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  }

  async createExpense(req: Request, res: Response) {
    try {
      const { title, category, amount, date, storeId } = req.body;
      const numericAmount = Number(amount);

      if (!title || !Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({
          success: false,
          message: "সঠিক খরচের বিবরণ এবং টাকার পরিমাণ দিন।",
        });
      }

      const created = await accountsService.createExpense({
        title: String(title),
        category: category ? String(category) : undefined,
        amount: numericAmount,
        date: date ? String(date) : undefined,
        storeId: storeId ? String(storeId) : undefined,
      });

      return res.status(201).json({ success: true, data: created });
    } catch (err) {
      console.error("Create expense error:", err);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  }

  async deleteExpense(req: Request, res: Response) {
    try {
      const deleted = await accountsService.deleteExpense(req.params.id);
      if (!deleted) {
        return res
          .status(404)
          .json({ success: false, message: "Expense not found" });
      }
      return res.json({ success: true, message: "Deleted", id: deleted.id });
    } catch (err) {
      console.error("Delete expense error:", err);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  }

  async collectOrder(req: Request, res: Response) {
    try {
      const isCollected = req.body?.isCollected !== false;
      const updated = await accountsService.setOrderCollected(
        req.params.id,
        isCollected
      );

      if (!updated) {
        return res
          .status(404)
          .json({ success: false, message: "Order not found" });
      }

      return res.json({ success: true, data: updated });
    } catch (err) {
      console.error("Collect order error:", err);
      return res.status(500).json({ success: false, message: "Server error" });
    }
  }
}