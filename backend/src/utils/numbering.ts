import { prisma } from "../config/prisma";

// Next username like NNS-2027-0007. Ignores custom names that are not plain numbers.
export async function nextNumber(prefix: string, width: number) {
  const rows = await prisma.user.findMany({
    where: { username: { startsWith: prefix } },
    select: { username: true },
  });
  const max = rows.reduce((m, r) => {
    const rest = r.username.slice(prefix.length);
    return /^\d+$/.test(rest) ? Math.max(m, Number(rest)) : m;
  }, 0);
  return prefix + String(max + 1).padStart(width, "0");
}