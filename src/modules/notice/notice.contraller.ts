import { Request, Response } from "express";
import { prisma } from "../../lib/prisma"; // আপনার prisma client-এর পাথ অনুযায়ী ঠিক করে নিন

export async function getNotices(req: Request, res: Response) {
  try {
    const includeAll = req.query.all === "true";
    const notices = await prisma.notice.findMany({
      where: includeAll ? undefined : { active: true },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      data: notices,
    });
  } catch (err) {
    console.error("getNotices error:", err);
    return res.status(500).json({
      success: false,
      message: "বিজ্ঞপ্তি লোড করা যায়নি।",
    });
  }
}

export async function createNotice(req: Request, res: Response) {
  try {
    const { title, message, type, ctaLabel, ctaHref, active } = req.body || {};
    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: "title এবং message আবশ্যক।",
      });
    }

    const validType =
      type === "offer" || type === "warning" ? type : "info";

    const created = await prisma.notice.create({
      data: {
        title: String(title).trim(),
        message: String(message).trim(),
        type: validType,
        ctaLabel: ctaLabel ? String(ctaLabel).trim() : null,
        ctaHref: ctaHref ? String(ctaHref).trim() : null,
        active: active !== false,
      },
    });

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    console.error("createNotice error:", err);
    return res.status(500).json({
      success: false,
      message: "বিজ্ঞপ্তি তৈরি করা যায়নি।",
    });
  }
}

export async function updateNotice(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { title, message, type, ctaLabel, ctaHref, active } = req.body || {};

    const updated = await prisma.notice.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title: String(title).trim() } : {}),
        ...(message !== undefined ? { message: String(message).trim() } : {}),
        ...(type !== undefined
          ? { type: type === "offer" || type === "warning" ? type : "info" }
          : {}),
        ...(ctaLabel !== undefined
          ? { ctaLabel: ctaLabel ? String(ctaLabel).trim() : null }
          : {}),
        ...(ctaHref !== undefined
          ? { ctaHref: ctaHref ? String(ctaHref).trim() : null }
          : {}),
        ...(active !== undefined ? { active: Boolean(active) } : {}),
      },
    });

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    console.error("updateNotice error:", err);
    return res.status(404).json({
      success: false,
      message: "বিজ্ঞপ্তি পাওয়া যায়নি বা আপডেট করা যায়নি।",
    });
  }
}

export async function deleteNotice(req: Request, res: Response) {
  try {
    const { id } = req.params;
    await prisma.notice.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "বিজ্ঞপ্তি মুছে ফেলা হয়েছে।",
    });
  } catch (err) {
    console.error("deleteNotice error:", err);
    return res.status(404).json({
      success: false,
      message: "বিজ্ঞপ্তি ডিলিট করা যায়নি।",
    });
  }
}