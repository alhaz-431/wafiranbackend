import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import * as service from "./product.service";
import { productQuerySchema } from "./product.validation";

export const list = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await service.list(productQuerySchema.parse(req.query), false);
  sendResponse(res, 200, "প্রোডাক্ট তালিকা", data, meta);
});

export const adminList = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await service.list(productQuerySchema.parse(req.query), true);
  sendResponse(res, 200, "প্রোডাক্ট তালিকা (admin)", data, meta);
});

export const getOne = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "প্রোডাক্ট", await service.getOne(req.params.idOrSlug));
});

export const create = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 201, "প্রোডাক্ট যোগ হয়েছে", await service.create(req.body));
});

export const bulkCreate = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 201, "প্রোডাক্টগুলো যোগ হয়েছে", await service.bulkCreate(req.body.products));
});

export const update = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "প্রোডাক্ট আপডেট হয়েছে", await service.update(req.params.id, req.body));
});

export const bulkUpdate = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "প্রোডাক্টগুলো আপডেট হয়েছে", await service.bulkUpdate(req.body.items));
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  const result = await service.remove(req.params.id);
  sendResponse(
    res,
    200,
    result.softDeleted
      ? "এই প্রোডাক্টের অর্ডার আছে, তাই মোছা হয়নি, শুধু লুকানো (inactive) হয়েছে"
      : "প্রোডাক্ট মুছে ফেলা হয়েছে",
    result,
  );
});
