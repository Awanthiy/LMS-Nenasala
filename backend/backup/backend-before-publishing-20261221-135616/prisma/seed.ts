import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, type Role } from "@prisma/client";

const prisma = new PrismaClient();

const courses = [
  { name: "Science", fee: 3000 },
  { name: "Mathematics", fee: 3000 },
  { name: "Tamil", fee: 2000 },
  { name: "English", fee: 2500 },
];

// Demo passwords for local development only.
const staff: { username: string; password: string; name: string; role: Role }[] = [
  { username: "admin", password: "admin123", name: "Admin User", role: "ADMIN" },
  { username: "office", password: "office123", name: "Office Staff", role: "OFFICE" },
];

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Do not seed demo accounts in production.");

  for (const c of courses) {
    await prisma.course.upsert({ where: { name: c.name }, update: {}, create: c });
  }
  for (const { password, ...u } of staff) {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.upsert({ where: { username: u.username }, update: {}, create: { ...u, passwordHash } });
  }
  console.log("Seed finished: 4 courses, admin and office accounts.");
}

main().finally(() => prisma.$disconnect());
