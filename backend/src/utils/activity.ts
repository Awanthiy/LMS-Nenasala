import type { ActivityKind, Role } from "@prisma/client";
import { prisma } from "../config/prisma";

// Office actions reach the admin as unread. The admin's own actions are saved as already read.
// This never stops the real action if the log cannot be written.
export async function logStudentActivity(
  actor: { id: number; name: string; role: string },
  kind: ActivityKind,
  studentId: number,
  what: string,
) {
  if (actor.role !== "OFFICE" && actor.role !== "ADMIN") return;
  try {
    const s = await prisma.student.findUnique({
      where: { id: studentId },
      include: { user: { select: { name: true, username: true } } },
    });
    if (!s) return;
    await prisma.activity.create({
      data: {
        kind,
        text: `${what}: ${s.user.name} (${s.user.username})`,
        byUserId: actor.id,
        byName: actor.name,
        byRole: actor.role as Role,
        read: actor.role === "ADMIN",
        link: `/admin/students/${studentId}`,
      },
    });
  } catch (error) {
    console.error("Could not save activity:", error instanceof Error ? error.message : error);
  }
}