import mongoose from "mongoose";

const tractorWorkSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    workDate: {
      type: Date,
      required: true
    },
    tractorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    trips: {
      type: Number,
      required: true,
      min: 1
    },
    ratePerTrip: {
      type: Number,
      required: true,
      min: 0
    },
    dieselCost: {
      type: Number,
      required: true,
      min: 0
    },
    driverCost: {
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

tractorWorkSchema.index({ businessId: 1, workDate: -1 });
tractorWorkSchema.index({ businessId: 1, tractorName: 1, workDate: -1 });

export const TractorWork = mongoose.model("TractorWork", tractorWorkSchema);
