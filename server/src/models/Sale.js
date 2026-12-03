import mongoose from "mongoose";

const saleItemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "Sand"
    },
    stockLotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockLot"
    },
    quantity: {
      type: Number,
      required: true,
      min: 0
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    baseQuantity: {
      type: Number,
      required: true,
      min: 0
    },
    rate: {
      type: Number,
      required: true,
      min: 0
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    invoiceNumber: {
      type: String,
      required: true,
      trim: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Party",
      required: true
    },
    saleDate: {
      type: Date,
      required: true
    },
    vehicleNumber: {
      type: String,
      trim: true,
      maxlength: 50,
      default: ""
    },
    items: {
      type: [saleItemSchema],
      validate: {
        validator(items) {
          return items.length > 0;
        },
        message: "At least one sale item is required"
      }
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    receivedAmount: {
      type: Number,
      required: true,
      min: 0
    },
    dueAmount: {
      type: Number,
      required: true,
      min: 0
    },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Partial", "Unpaid"],
      required: true
    },
    receiptAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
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

saleSchema.index(
  { businessId: 1, invoiceNumber: 1 },
  { unique: true }
);
saleSchema.index({ businessId: 1, customerId: 1, saleDate: -1 });

export const Sale = mongoose.model("Sale", saleSchema);
