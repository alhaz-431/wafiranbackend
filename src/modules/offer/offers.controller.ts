import { Request, Response } from "express";
import { prisma } from "../../lib/prisma";

type OfferPosition = "LEFT" | "RIGHT" | "BOTH";

function parseDateOrNull(value: unknown): Date | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function normalizePosition(value: unknown): OfferPosition {
  if (value === "LEFT" || value === "RIGHT" || value === "BOTH") {
    return value;
  }
  return "BOTH";
}

function normalizeDiscount(value: unknown): number {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(95, Math.round(num));
}

export async function listOffers(req: Request, res: Response) {
  try {
    const includeInactive = req.query.includeInactive === "true";
    const categorySlug =
      typeof req.query.categorySlug === "string"
        ? req.query.categorySlug.trim()
        : "";
    const now = new Date();

    const offers = await prisma.offer.findMany({
      where: {
        ...(includeInactive ? {} : { isActive: true }),
        ...(categorySlug ? { categorySlug } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    const result = includeInactive
      ? offers
      : offers.filter((offer) => {
          if (offer.isYearRound) return true;
          if (offer.startAt && now < offer.startAt) return false;
          if (offer.endAt && now > offer.endAt) return false;
          return true;
        });

    return res.json({ success: true, data: result });
  } catch (error) {
    console.error("listOffers error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch offers" });
  }
}

export async function createOffer(req: Request, res: Response) {
  try {
    const body = req.body ?? {};
    const title = typeof body.title === "string" ? body.title.trim() : "";

    if (!title) {
      return res
        .status(400)
        .json({ success: false, message: "Offer title is required" });
    }

    const discountPercent = normalizeDiscount(body.discountPercent);
    const isYearRound = Boolean(body.isYearRound);
    const rawHours = Number(body.durationHours ?? 0);
    const durationHours =
      Number.isFinite(rawHours) && rawHours > 0 ? Math.round(rawHours) : null;

    const startAt = isYearRound ? null : parseDateOrNull(body.startAt) ?? new Date();
    let endAt = isYearRound ? null : parseDateOrNull(body.endAt);

    if (!isYearRound && !endAt && startAt && durationHours) {
      endAt = new Date(startAt.getTime() + durationHours * 60 * 60 * 1000);
    }

    const badge =
      typeof body.badge === "string" && body.badge.trim()
        ? body.badge.trim()
        : discountPercent > 0
        ? `${discountPercent}% ছাড়`
        : "অফার";

    const created = await prisma.offer.create({
      data: {
        title,
        subtitle:
          typeof body.subtitle === "string" && body.subtitle.trim()
            ? body.subtitle.trim()
            : null,
        badge,
        discountPercent,
        categorySlug:
          typeof body.categorySlug === "string" && body.categorySlug.trim()
            ? body.categorySlug.trim()
            : null,
        position: normalizePosition(body.position),
        isActive: body.isActive !== false,
        isYearRound,
        durationHours,
        startAt,
        endAt,
      },
    });

    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error("createOffer error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to create offer" });
  }
}

export async function updateOffer(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const body = req.body ?? {};

    const existing = await prisma.offer.findUnique({ where: { id } });
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Offer not found" });
    }

    const isYearRound =
      body.isYearRound !== undefined
        ? Boolean(body.isYearRound)
        : existing.isYearRound;

    const discountPercent =
      body.discountPercent !== undefined
        ? normalizeDiscount(body.discountPercent)
        : existing.discountPercent;

    const rawHours =
      body.durationHours !== undefined
        ? Number(body.durationHours)
        : existing.durationHours ?? 0;
    const durationHours =
      Number.isFinite(rawHours) && rawHours > 0 ? Math.round(rawHours) : null;

    const startAt = isYearRound
      ? null
      : body.startAt !== undefined
      ? parseDateOrNull(body.startAt)
      : existing.startAt;

    let endAt = isYearRound
      ? null
      : body.endAt !== undefined
      ? parseDateOrNull(body.endAt)
      : existing.endAt;

    if (!isYearRound && !endAt && startAt && durationHours) {
      endAt = new Date(startAt.getTime() + durationHours * 60 * 60 * 1000);
    }

    const updated = await prisma.offer.update({
      where: { id },
      data: {
        title:
          body.title !== undefined
            ? String(body.title).trim() || existing.title
            : existing.title,
        subtitle:
          body.subtitle !== undefined
            ? String(body.subtitle).trim() || null
            : existing.subtitle,
        badge:
          body.badge !== undefined
            ? String(body.badge).trim() || null
            : existing.badge,
        discountPercent,
        categorySlug:
          body.categorySlug !== undefined
            ? String(body.categorySlug).trim() || null
            : existing.categorySlug,
        position:
          body.position !== undefined
            ? normalizePosition(body.position)
            : existing.position,
        isActive:
          body.isActive !== undefined
            ? Boolean(body.isActive)
            : existing.isActive,
        isYearRound,
        durationHours,
        startAt,
        endAt,
      },
    });

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.error("updateOffer error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update offer" });
  }
}

export async function deleteOffer(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const existing = await prisma.offer.findUnique({ where: { id } });
    if (!existing) {
      return res
        .status(404)
        .json({ success: false, message: "Offer not found" });
    }

    await prisma.offer.delete({ where: { id } });
    return res.json({ success: true, message: "Offer deleted" });
  } catch (error) {
    console.error("deleteOffer error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to delete offer" });
  }
}