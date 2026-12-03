import mongoose from "mongoose";

const cashBankTransactionSchema = new mongoose.Schema(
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
      enum: ["Deposit", "Withdrawal", "Transfer"],
      required: true
    },
    fromAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null
    },
    toAccountId: {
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
    referenceNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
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

cashBankTransactionSchema.index(
  { businessId: 1, transactionNumber: 1 },
  { unique: true }
);

export const CashBankTransaction =
  mongoose.model("CashBankTransaction", cashBankTransactionSchema);
