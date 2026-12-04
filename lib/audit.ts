import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function recordAuditLog(params: {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId || null,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId || null,
        metadata: params.metadata ?? undefined,
        ipAddress: params.ipAddress || null,
      },
    });
  } catch (error) {
    console.error("Audit log write failed:", error);
  }
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: "INFO" | "CONTRACT" | "PAYMENT" | "VERIFICATION" | "DISPUTE";
  link?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type || "INFO",
        link: params.link || null,
      },
    });
  } catch (error) {
    console.error("Notification write failed:", error);
  }
}
