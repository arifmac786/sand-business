import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    expenseNumber: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: [
        "Transport",
        "Labour",
        "Fuel",
        "Loading",
        "Unloading",
        "Office",
        "Rent",
        "Maintenance",
        "Other"
      ],
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 1
    },
    paymentAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true
    },
    expenseDate: {
      type: Date,
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    attachmentUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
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

expenseSchema.index(
  { businessId: 1, expenseNumber: 1 },
  { unique: true }
);
expenseSchema.index({ businessId: 1, expenseDate: -1, category: 1 });

export const Expense = mongoose.model("Expense", expenseSchema);
