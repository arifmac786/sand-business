import { AuditLog } from "../models/AuditLog.js";

export async function recordAudit({
  businessId = null,
  userId = null,
  action,
  entityType,
  entityId = null,
  previousData = null,
  newData = null,
  req = null
}) {
  return AuditLog.create({
    businessId,
    userId,
    action,
    entityType,
    entityId,
    previousData,
    newData,
    ipAddress:
      req?.ip ||
      req?.headers?.["x-forwarded-for"] ||
      "",
    userAgent: req?.headers?.["user-agent"] || ""
  });
}
