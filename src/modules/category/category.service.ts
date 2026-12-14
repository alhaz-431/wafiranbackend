import { prisma } from "../../lib/prisma";
import { slugify } from "../../utils/slugify";

export const list = () =>
  prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });

export const create = (name: string) => prisma.category.create({ data: { name, slug: slugify(name) } });

export const update = (id: string, name: string) =>
  prisma.category.update({ where: { id }, data: { name, slug: slugify(name) } });

// ক্যাটাগরি মুছলে তার প্রোডাক্টগুলো "ক্যাটাগরি ছাড়া" হয়ে যায় (মুছে যায় না)
export const remove = (id: string) => prisma.category.delete({ where: { id } });
