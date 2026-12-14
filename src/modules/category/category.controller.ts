import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import * as service from "./category.service";

export const list = catchAsync(async (_req: Request, res: Response) => {
  sendResponse(res, 200, "ক্যাটাগরি তালিকা", await service.list());
});

export const create = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 201, "ক্যাটাগরি তৈরি হয়েছে", await service.create(req.body.name));
});

export const update = catchAsync(async (req: Request, res: Response) => {
  sendResponse(res, 200, "ক্যাটাগরি আপডেট হয়েছে", await service.update(req.params.id, req.body.name));
});

export const remove = catchAsync(async (req: Request, res: Response) => {
  await service.remove(req.params.id);
  sendResponse(res, 200, "ক্যাটাগরি মুছে ফেলা হয়েছে");
});
