import mongoose from "mongoose";

const inventoryUnitSchema = new mongoose.Schema(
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
      maxlength: 100
    },
    isBaseUnit: {
      type: Boolean,
      default: false
    },
    toBaseNumerator: {
      type: Number,
      min: 1,
      default: null
    },
    toBaseDenominator: {
      type: Number,
      min: 1,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

inventoryUnitSchema.index(
  { businessId: 1, code: 1 },
  { unique: true }
);

export const InventoryUnit =
  mongoose.model("InventoryUnit", inventoryUnitSchema);
