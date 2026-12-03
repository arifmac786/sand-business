import mongoose from "mongoose";

const paymentAllocationSchema = new mongoose.Schema(
  {
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    invoiceType: {
      type: String,
      enum: ["Purchase", "Sale"],
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 1
    }
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    paymentNumber: {
      type: String,
      required: true,
      trim: true
    },
    partyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Party",
      required: true
    },
    partyType: {
      type: String,
      enum: ["Supplier", "Customer"],
      required: true
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 1
    },
    paymentDate: {
      type: Date,
      required: true
    },
    referenceNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },
    allocations: {
      type: [paymentAllocationSchema],
      default: []
    },
    advanceAmount: {
      type: Number,
      required: true,
      min: 0
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

paymentSchema.index(
  { businessId: 1, paymentNumber: 1 },
  { unique: true }
);
paymentSchema.index(
  { businessId: 1, referenceNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { referenceNumber: { $type: "string", $ne: "" } }
  }
);

export const Payment = mongoose.model("Payment", paymentSchema);
