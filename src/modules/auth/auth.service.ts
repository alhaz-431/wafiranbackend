import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import { signToken } from "../../lib/jwt";
import { AppError } from "../../utils/AppError";

const publicUser = {
  id: true,
  name: true,
  phone: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
} as const;

export const register = async (input: { name: string; phone: string; email?: string; password: string }) => {
  const exists = await prisma.user.findUnique({ where: { phone: input.phone } });
  if (exists) throw new AppError(409, "এই ফোন নম্বরে আগে থেকেই একাউন্ট আছে");

  const hashed = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: { name: input.name, phone: input.phone, email: input.email, password: hashed },
    select: publicUser,
  });

  return { user, token: signToken({ id: user.id, role: user.role }) };
};

export const login = async (input: { phone: string; password: string }) => {
  const user = await prisma.user.findUnique({ where: { phone: input.phone } });
  if (!user) throw new AppError(401, "ফোন নম্বর বা পাসওয়ার্ড ভুল");

  const ok = await bcrypt.compare(input.password, user.password);
  if (!ok) throw new AppError(401, "ফোন নম্বর বা পাসওয়ার্ড ভুল");

  if (user.status === "BANNED") throw new AppError(403, "আপনার একাউন্ট ব্যান করা হয়েছে");

  const { password: _pw, ...safe } = user;
  return { user: safe, token: signToken({ id: user.id, role: user.role }) };
};

export const getMe = async (id: string) => {
  const user = await prisma.user.findUnique({ where: { id }, select: publicUser });
  if (!user) throw new AppError(404, "ইউজার পাওয়া যায়নি");
  return user;
};

export const changePassword = async (id: string, oldPassword: string, newPassword: string) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(404, "ইউজার পাওয়া যায়নি");

  const ok = await bcrypt.compare(oldPassword, user.password);
  if (!ok) throw new AppError(400, "পুরনো পাসওয়ার্ড ভুল");

  await prisma.user.update({ where: { id }, data: { password: await bcrypt.hash(newPassword, 10) } });
};
