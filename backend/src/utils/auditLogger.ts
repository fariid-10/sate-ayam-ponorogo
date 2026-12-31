import type { Request } from "express";
import { prisma } from "../config/database";
import { getClientIp } from "../middlewares/rateLimiter";

export interface AuditLogInput {
  action: string;
  entity: "user" | "settings" | "inventory" | "product" | "expense" | "catering" | "promo";
  entityId?: string | number | null;
  summary: string;
}

/**
 * Safely writes an admin audit log entry without blocking or failing the main transaction.
 */
export async function writeAuditLog(
  req: Request,
  input: AuditLogInput,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        storeId: req.storeId || "sate-mas-yudi",
        userId: req.user?.id ?? null,
        action: input.action,
        entity: input.entity,
        entityId:
          input.entityId !== undefined && input.entityId !== null
            ? String(input.entityId)
            : null,
        summary: input.summary,
        ipAddress: getClientIp(req),
      },
    });
  } catch (err) {
    console.error("[AuditLog Error]", err);
  }
}
