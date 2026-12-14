import { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import * as authService from "./auth.service";

export const register = catchAsync(async (req: Request, res: Response) => {
  const data = await authService.register(req.body);
  sendResponse(res, 201, "একাউন্ট তৈরি হয়েছে", data);
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const data = await authService.login(req.body);
  sendResponse(res, 200, "লগইন সফল", data);
});

export const me = catchAsync(async (req: Request, res: Response) => {
  const data = await authService.getMe(req.user!.id);
  sendResponse(res, 200, "প্রোফাইল", data);
});

export const changePassword = catchAsync(async (req: Request, res: Response) => {
  await authService.changePassword(req.user!.id, req.body.oldPassword, req.body.newPassword);
  sendResponse(res, 200, "পাসওয়ার্ড পরিবর্তন হয়েছে");
});



