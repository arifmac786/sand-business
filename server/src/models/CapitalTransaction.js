import mongoose from "mongoose";

const capitalTransactionSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    transactionNumber: {
      type: String,
      required: true,
      trim: true
    },
    transactionType: {
      type: String,
      enum: ["CapitalContribution", "OwnerDrawings"],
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
    date: {
      type: Date,
      required: true
    },
    description: {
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

capitalTransactionSchema.index(
  { businessId: 1, transactionNumber: 1 },
  { unique: true }
);

export const CapitalTransaction =
  mongoose.model("CapitalTransaction", capitalTransactionSchema);
