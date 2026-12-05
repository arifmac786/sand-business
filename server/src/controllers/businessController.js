import { ApiResponse } from "../utils/ApiResponse.js";
import {
  addMember,
  createBusiness,
  deactivateBusiness,
  listBusinesses,
  removeMember,
  updateBusiness,
  updateMember
} from "../services/businessService.js";
import { BusinessMember } from "../models/BusinessMember.js";
import { recordAudit } from "../services/auditService.js";

export async function create(req, res) {
  const business = await createBusiness(req.user._id, req.body);
  await recordAudit({
    businessId: business._id,
    userId: req.user._id,
    action: "BUSINESS_CREATED",
    entityType: "Business",
    entityId: business._id,
    newData: { name: business.name },
    req
  });
  const response = new ApiResponse(
    201,
    { business },
    "Business created successfully"
  );
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const businesses = await listBusinesses(req.user._id);
  const response = new ApiResponse(
    200,
    { businesses },
    "Businesses retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function get(req, res) {
  const membership = await BusinessMember.findOne({
    businessId: req.business._id,
    userId: req.user._id,
    status: "active"
  }).lean();

  const response = new ApiResponse(
    200,
    { business: { ...req.business.toObject(), role: membership?.role } },
    "Business retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function update(req, res) {
  const business = await updateBusiness(req.business, req.body);
  const response = new ApiResponse(
    200,
    { business },
    "Business updated successfully"
  );
  res.status(response.statusCode).json(response.body);
}

export async function listMembers(req, res) {
  const members = await BusinessMember.find({
    businessId: req.business._id
  })
    .populate("userId", "name email isActive")
    .sort({ createdAt: -1 })
    .lean();

  const response = new ApiResponse(
    200,
    { members },
    "Business members retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function createMember(req, res) {
  const member = await addMember(
    req.business._id,
    req.user._id,
    req.body
  );
  await recordAudit({
    businessId: req.business._id,
    userId: req.user._id,
    action: "BUSINESS_MEMBER_ADDED",
    entityType: "BusinessMember",
    entityId: member._id,
    newData: {
      userId: member.userId,
      role: member.role,
      status: member.status
    },
    req
  });
  const response = new ApiResponse(
    201,
    { member },
    "Business member added"
  );
  res.status(response.statusCode).json(response.body);
}

export async function updateMemberRecord(req, res) {
  const member = await updateMember(
    req.business._id,
    req.params.memberId,
    req.body
  );
  await recordAudit({
    businessId: req.business._id,
    userId: req.user._id,
    action: "BUSINESS_MEMBER_UPDATED",
    entityType: "BusinessMember",
    entityId: member._id,
    newData: { role: member.role, status: member.status },
    req
  });
  const response = new ApiResponse(
    200,
    { member },
    "Business member updated"
  );
  res.status(response.statusCode).json(response.body);
}

export async function removeMemberRecord(req, res) {
  const member = await removeMember(
    req.business._id,
    req.params.memberId
  );
  await recordAudit({
    businessId: req.business._id,
    userId: req.user._id,
    action: "BUSINESS_MEMBER_REMOVED",
    entityType: "BusinessMember",
    entityId: member._id,
    previousData: { role: member.role, status: member.status },
    req
  });
  const response = new ApiResponse(
    200,
    { member },
    "Business member removed"
  );
  res.status(response.statusCode).json(response.body);
}

export async function deactivate(req, res) {
  const business = await deactivateBusiness(req.business);
  const response = new ApiResponse(
    200,
    { business },
    "Business deactivated"
  );
  res.status(response.statusCode).json(response.body);
}
