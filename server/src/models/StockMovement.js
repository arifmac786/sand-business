import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    movementType: {
      type: String,
      enum: ["PURCHASE", "SALE", "RETURN_IN", "RETURN_OUT", "ADJUSTMENT"],
      required: true
    },
    sourceType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    date: {
      type: Date,
      required: true
    },
    unitCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    quantity: {
      type: Number,
      required: true
    },
    baseQuantity: {
      type: Number,
      required: true
    },
    costPaisePerBaseUnit: {
      type: Number,
      default: 0,
      min: 0
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

stockMovementSchema.index(
  { businessId: 1, sourceType: 1, sourceId: 1 },
  { unique: true }
);
stockMovementSchema.index({ businessId: 1, date: -1 });

export const StockMovement =
  mongoose.model("StockMovement", stockMovementSchema);
