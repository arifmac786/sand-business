import mongoose from "mongoose";

const stockLotSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    sourceType: {
      type: String,
      required: true,
      trim: true
    },
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    sourceItemIndex: {
      type: Number,
      required: true,
      min: 0
    },
    purchaseNumber: {
      type: String,
      trim: true,
      default: ""
    },
    invoiceNumber: {
      type: String,
      trim: true,
      default: ""
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Party",
      default: null
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      required: true
    },
    unitCode: {
      type: String,
      trim: true,
      uppercase: true,
      required: true
    },
    receivedBaseQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    availableBaseQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    date: {
      type: Date,
      required: true
    }
  },
  { timestamps: true }
);

stockLotSchema.index(
  { businessId: 1, sourceType: 1, sourceId: 1, sourceItemIndex: 1 },
  { unique: true }
);
stockLotSchema.index({ businessId: 1, availableBaseQuantity: 1, date: 1 });

export const StockLot = mongoose.model("StockLot", stockLotSchema);
