import "./src/config/env";
import { prisma } from "./src/config/prisma";

async function main() {
  const admins: any[] = await prisma.user.findMany({ where: { role: "ADMIN" } });
  if (admins.length === 0) return console.log("No admin account found. Run: npx prisma db seed");

  const admin = admins.find((a) => a.username === "admin") ?? admins[0];
  const field = Object.keys(admin).find((k) => /password/i.test(k) && String(admin[k]).startsWith("$"));
  if (!field) return console.log("Password field not found:", Object.keys(admin));

  const name = String(admin[field]).startsWith("$argon2") ? "argon2" : "bcryptjs";
  const mod: any = await import(name).catch(() => import("bcrypt"));
  const lib = mod.default ?? mod;
  const hash = name === "argon2" ? await lib.hash("admin123") : await lib.hash("admin123", 10);

  await prisma.user.update({ where: { id: admin.id }, data: { [field]: hash, status: "ACTIVE" } });
  console.log("Done. Username:", admin.username, " Password: admin123");
}

main().catch(console.error).finally(() => prisma.$disconnect());
