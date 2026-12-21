import { prisma } from "../config/prisma";

// One settings row (id 1). It is created the first time it is needed.
export function getSettings() {
  return prisma.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}