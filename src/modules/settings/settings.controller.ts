import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_SETTINGS_ID = "default";

const ALLOWED_FIELDS = [
  "storeName",
  "logoUrl",
  "bannerTitle",
  "bannerSubtitle",
  "bannerImage",
  "marqueeText",
  "footerAbout",
  "footerPhone",
  "footerEmail",
  "footerAddress",
  "footerCopyright",
] as const;

export async function getStoreSettings(_req: Request, res: Response) {
  try {
    let settings = await prisma.storeSetting.findUnique({
      where: { id: DEFAULT_SETTINGS_ID },
    });

    if (!settings) {
      settings = await prisma.storeSetting.create({
        data: { id: DEFAULT_SETTINGS_ID },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Store settings fetched successfully",
      data: settings,
    });
  } catch (error) {
    console.error("Error fetching store settings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch store settings",
    });
  }
}

export async function updateStoreSettings(req: Request, res: Response) {
  try {
    const body = req.body || {};
    const updateData: Record<string, string> = {};

    for (const field of ALLOWED_FIELDS) {
      if (typeof body[field] === "string") {
        updateData[field] = body[field].trim();
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid settings fields provided to update",
      });
    }

    const updated = await prisma.storeSetting.upsert({
      where: { id: DEFAULT_SETTINGS_ID },
      update: updateData,
      create: {
        id: DEFAULT_SETTINGS_ID,
        ...updateData,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Store settings updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Error updating store settings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update store settings",
    });
  }
}