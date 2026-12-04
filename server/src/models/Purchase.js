import mongoose from "mongoose";

const purchaseItemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "Sand"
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

const purchaseSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    purchaseNumber: {
      type: String,
      required: true,
      trim: true
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Party",
      required: true
    },
    purchaseDate: {
      type: Date,
      required: true
    },
    invoiceNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    vehicleNumber: {
      type: String,
      trim: true,
      maxlength: 50,
      default: ""
    },
    unloadingPlace: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },
    items: {
      type: [purchaseItemSchema],
      validate: {
        validator(items) {
          return items.length > 0;
        },
        message: "At least one purchase item is required"
      }
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    paidAmount: {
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
    paymentAccountId: {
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

purchaseSchema.index(
  { businessId: 1, purchaseNumber: 1 },
  { unique: true }
);
purchaseSchema.index(
  { businessId: 1, supplierId: 1, purchaseDate: -1 }
);
purchaseSchema.index(
  { businessId: 1, invoiceNumber: 1 },
  { unique: true, partialFilterExpression: { invoiceNumber: { $type: "string", $ne: "" } } }
);

export const Purchase = mongoose.model("Purchase", purchaseSchema);
