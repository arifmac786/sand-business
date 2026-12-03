import mongoose from "mongoose";

const businessSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },
    address: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ""
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 15,
      default: ""
    },
    currency: {
      type: String,
      default: "INR"
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata"
    },
    locale: {
      type: String,
      default: "en-IN"
    },
    financialYearStartMonth: {
      type: Number,
      min: 1,
      max: 12,
      default: 4
    },
    inventoryValuationMethod: {
      type: String,
      enum: ["WEIGHTED_AVERAGE"],
      default: "WEIGHTED_AVERAGE"
    },
    allowNegativeStock: {
      type: Boolean,
      default: false
    },
    stockLotsInitialized: {
      type: Boolean,
      default: false
    },
    saleInvoiceSequence: {
      type: Number,
      min: 0,
      default: 0
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

businessSchema.index({ name: 1 });

export const Business = mongoose.model("Business", businessSchema);
