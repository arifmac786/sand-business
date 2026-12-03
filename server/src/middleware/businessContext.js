import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";
import { Business } from "../models/Business.js";
import { BusinessMember } from "../models/BusinessMember.js";

export function requireBusiness(allowedRoles = []) {
  return async (req, _res, next) => {
    try {
      const businessId =
        req.params.businessId ||
        req.header("x-business-id") ||
        req.body?.businessId;

      if (!mongoose.isValidObjectId(businessId)) {
        throw new ApiError(400, "A valid businessId is required");
      }

      const business = await Business.findOne({
        _id: businessId,
        isActive: true
      });

      if (!business) {
        throw new ApiError(404, "Business not found");
      }

      const membership = await BusinessMember.findOne({
        businessId: business._id,
        userId: req.user._id,
        status: "active"
      });

      if (!membership) {
        throw new ApiError(403, "You are not a member of this business");
      }

      if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(membership.role)
      ) {
        throw new ApiError(
          403,
          "You do not have permission to perform this operation"
        );
      }

      req.business = business;
      req.businessMembership = membership;
      req.businessId = business._id;
      next();
    } catch (error) {
      next(error);
    }
  };
}
