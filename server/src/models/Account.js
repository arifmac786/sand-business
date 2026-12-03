import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 30
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    type: {
      type: String,
      enum: ["Asset", "Liability", "Equity", "Income", "Expense"],
      required: true
    },
    normalBalance: {
      type: String,
      enum: ["Debit", "Credit"],
      required: true
    },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null
    },
    isSystem: {
      type: Boolean,
      default: false
    },
    isActive: {
      type: Boolean,
      default: true
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    }
  },
  { timestamps: true }
);

accountSchema.index(
  { businessId: 1, code: 1 },
  { unique: true }
);
accountSchema.index({ businessId: 1, type: 1, isActive: 1 });

export const Account = mongoose.model("Account", accountSchema);
