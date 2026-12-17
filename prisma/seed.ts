import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const phone = process.env.ADMIN_PHONE?.trim();
  const rawPassword = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Admin";

  if (!phone || !rawPassword) {
    throw new Error(
      "❌ ADMIN_PHONE এবং ADMIN_PASSWORD অবশ্যই .env ফাইলে সেট থাকতে হবে।"
    );
  }

  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  const admin = await prisma.user.upsert({
    where: { phone },
    update: {
      name,
      password: hashedPassword,
      role: "ADMIN",
    },
    create: {
      name,
      phone,
      password: hashedPassword,
      role: "ADMIN",
    },
  });

  console.log(`✅ Admin ready: ${admin.name} (${admin.phone})`);
}

main()
  .catch((error) => {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });