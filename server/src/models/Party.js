import mongoose from "mongoose";

const partySchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ""
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: ""
    },
    address: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 15,
      default: ""
    },
    partyType: {
      type: String,
      enum: ["Supplier", "Customer", "Both"],
      required: true
    },
    openingBalance: {
      type: Number,
      min: 0,
      default: 0
    },
    balanceType: {
      type: String,
      enum: ["Debit", "Credit"],
      default: "Debit"
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

partySchema.index({ businessId: 1, name: 1 });
partySchema.index({ businessId: 1, partyType: 1, isActive: 1 });

export const Party = mongoose.model("Party", partySchema);
