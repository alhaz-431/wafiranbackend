import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import * as service from "./order.service";
import { adminOrderQuerySchema } from "./order.validation";

// ---- Customer / Guest ----
export const create = catchAsync(async (req: Request, res: Response) => {
  // Guest checkout works without login; attach userId only if an authenticated user exists
  const userId = (req as any).user?.id ?? null;
  sendResponse(res, 201, "অর্ডার সফল হয়েছে", await service.create(userId, req.body));
});

export const trackPublic = catchAsync(async (req: Request, res: Response) => {
  const code = typeof req.query.code === "string" ? req.query.code : "";
  const phone = typeof req.query.phone === "string" ? req.query.phone : "";
  const orders = await service.trackPublic(code, phone);
  sendResponse(res, 200, "অর্ডার ট্র্যাকিং তথ্য", orders);
});

export const listMine = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "আমার অর্ডার", await service.listMine(req.user!.id));
});

export const getMine = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "অর্ডার", await service.getMine(req.user!.id, req.params.id));
});

export const updateMine = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "অর্ডার আপডেট হয়েছে", await service.updateMine(req.user!.id, req.params.id, req.body));
});

export const cancelMine = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "অর্ডার বাতিল হয়েছে", await service.cancelMine(req.user!.id, req.params.id));
});

// ---- Admin ----
export const adminList = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await service.adminList(adminOrderQuerySchema.parse(req.query));
  sendResponse(res, 200, "সব অর্ডার", data, meta);
});

export const adminGet = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "অর্ডার", await service.adminGet(req.params.id));
});

export const adminUpdateStatus = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "স্ট্যাটাস আপডেট হয়েছে", await service.adminUpdateStatus(req.params.id, req.body.status));
});

export const adminDelete = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "অর্ডার ডিলিট হয়েছে", await service.adminDelete(req.params.id));
});