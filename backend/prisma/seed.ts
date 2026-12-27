import "dotenv/config";
import bcrypt from "bcryptjs";
import { Role } from "../generated/prisma/enums.js";
import { prisma } from "../src/lib/prisma.js";

async function seedAdmin() {
  const name = process.env.ADMIN_NAME || "Admin";
  const email = process.env.ADMIN_EMAIL || "admin@krikbuzz.live"
  const password = process.env.ADMIN_PASSWORD || "Admin@123";

  const hashedPassword = await bcrypt.hash(password, 10); 

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      password: hashedPassword,
      role: Role.ADMIN,
    },
    create: {
      name,
      email,
      password: hashedPassword,
      role: Role.ADMIN,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  console.log("[Seed] Admin user ready:", admin);
}

seedAdmin()
  .catch((error) => {
    console.error("[Seed] Failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
