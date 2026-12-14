import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const phone = process.env.ADMIN_PHONE!;
  const password = await bcrypt.hash(process.env.ADMIN_PASSWORD!, 10);

  const admin = await prisma.user.upsert({
    where: { phone },
    update: {},
    create: { name: process.env.ADMIN_NAME || "Admin", phone, password, role: "ADMIN" },
  });

  console.log(`✅ Admin ready: ${admin.phone}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
