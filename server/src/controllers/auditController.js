import { ApiResponse } from "../utils/ApiResponse.js";
import { AuditLog } from "../models/AuditLog.js";

export async function list(req, res) {
  const logs = await AuditLog.find({ businessId: req.businessId })
    .populate("userId", "name email")
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();

  const response = new ApiResponse(
    200,
    { logs },
    "Audit logs retrieved"
  );
  res.status(response.statusCode).json(response.body);
}
