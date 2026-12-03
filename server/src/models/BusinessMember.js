import mongoose from "mongoose";

const businessMemberSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    role: {
      type: String,
      enum: ["owner", "admin", "accountant", "manager", "staff"],
      required: true
    },
    status: {
      type: String,
      enum: ["active", "inactive", "invited"],
      default: "active"
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  { timestamps: true }
);

businessMemberSchema.index(
  { businessId: 1, userId: 1 },
  { unique: true }
);
businessMemberSchema.index({ userId: 1, status: 1 });
businessMemberSchema.index({ businessId: 1, status: 1 });

export const BusinessMember =
  mongoose.model("BusinessMember", businessMemberSchema);
