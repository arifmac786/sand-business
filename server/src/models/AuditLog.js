import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      default: null
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    entityType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    previousData: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    newData: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    }
  },
  { timestamps: true, immutable: true }
);

auditLogSchema.index({ businessId: 1, createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

auditLogSchema.pre(
  ["findOneAndUpdate", "updateOne", "deleteOne", "findOneAndDelete"],
  function preventAuditMutation(next) {
    next(new Error("Audit logs are immutable"));
  }
);

auditLogSchema.pre("save", async function preventAuditUpdate(next) {
  if (!this.isNew) {
    return next(new Error("Audit logs are immutable"));
  }
  next();
});

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
