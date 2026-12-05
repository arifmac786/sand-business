import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";
import { Business } from "../models/Business.js";
import { BusinessMember } from "../models/BusinessMember.js";
import { User } from "../models/User.js";

export async function createBusiness(userId, data) {
  const session = await mongoose.startSession();

  try {
    let business;

    await session.withTransaction(async () => {
      [business] = await Business.create([data], { session });
      await BusinessMember.create(
        [
          {
            businessId: business._id,
            userId,
            role: "owner",
            status: "active"
          }
        ],
        { session }
      );
    });

    return business;
  } catch (error) {
    if (error.message?.includes("Transaction numbers")) {
      throw new ApiError(
        503,
        "Business creation requires a replica-set MongoDB deployment"
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function listBusinesses(userId) {
  const memberships = await BusinessMember.find({
    userId,
    status: "active"
  }).select("businessId role");

  const businessIds = memberships.map((member) => member.businessId);
  const businesses = await Business.find({
    _id: { $in: businessIds },
    isActive: true
  }).lean();

  const roleByBusiness = new Map(
    memberships.map((member) => [
      String(member.businessId),
      member.role
    ])
  );

  return businesses.map((business) => ({
    ...business,
    role: roleByBusiness.get(String(business._id))
  }));
}

export async function updateBusiness(business, data) {
  Object.assign(business, data);
  await business.save();
  return business;
}

export async function addMember(businessId, invitedBy, data) {
  let userId = data.userId;
  if (!userId && data.email) {
    const user = await User.findOne({
      email: data.email.toLowerCase(),
      isActive: true
    }).select("_id");
    if (!user) {
      throw new ApiError(
        404,
        "No active account exists with this email. Ask the person to register first."
      );
    }
    userId = user._id;
  }

  const existing = await BusinessMember.findOne({
    businessId,
    userId
  });

  if (existing) {
    throw new ApiError(409, "This user is already a business member");
  }

  return BusinessMember.create({
    businessId,
    userId,
    role: data.role,
    status: data.status || "active",
    invitedBy
  });
}

export async function updateMember(businessId, memberId, data) {
  const member = await BusinessMember.findOne({
    _id: memberId,
    businessId
  });

  if (!member) {
    throw new ApiError(404, "Business member not found");
  }

  const resultingRole = data.role || member.role;
  const resultingStatus = data.status || member.status;

  if (
    member.role === "owner" &&
    member.status === "active" &&
    (resultingRole !== "owner" || resultingStatus !== "active")
  ) {
    const otherActiveOwners = await BusinessMember.countDocuments({
      businessId,
      role: "owner",
      status: "active",
      _id: { $ne: member._id }
    });

    if (otherActiveOwners === 0) {
      throw new ApiError(
        400,
        "The business must have at least one active owner"
      );
    }
  }

  if (data.role) {
    member.role = data.role;
  }
  if (data.status) {
    member.status = data.status;
  }

  await member.save();

  return member;
}

export async function removeMember(businessId, memberId) {
  const member = await BusinessMember.findOne({
    _id: memberId,
    businessId
  });

  if (!member) {
    throw new ApiError(404, "Business member not found");
  }

  if (member.role === "owner" && member.status === "active") {
    const activeOwners = await BusinessMember.countDocuments({
      businessId,
      role: "owner",
      status: "active"
    });

    if (activeOwners <= 1) {
      throw new ApiError(
        400,
        "Cannot remove the last active owner"
      );
    }
  }

  await member.deleteOne();
  return member;
}

export async function deactivateBusiness(business) {
  business.isActive = false;
  await business.save();
  return business;
}
