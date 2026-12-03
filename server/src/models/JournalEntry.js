import mongoose from "mongoose";

const journalLineSchema = new mongoose.Schema(
  {
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true
    },
    debit: {
      type: Number,
      min: 0,
      default: 0
    },
    credit: {
      type: Number,
      min: 0,
      default: 0
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    partyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Party",
      default: null
    }
  },
  { _id: false }
);

const journalEntrySchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true
    },
    entryNumber: {
      type: String,
      required: true,
      trim: true
    },
    date: {
      type: Date,
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    sourceType: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "manual"
    },
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    postingType: {
      type: String,
      enum: ["manual", "automatic"],
      default: "manual"
    },
    status: {
      type: String,
      enum: ["draft", "posted", "reversed"],
      default: "draft"
    },
    lines: {
      type: [journalLineSchema],
      required: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    postedAt: {
      type: Date,
      default: null
    },
    reversedEntryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JournalEntry",
      default: null
    }
  },
  { timestamps: true }
);

journalEntrySchema.index(
  { businessId: 1, entryNumber: 1 },
  { unique: true }
);
journalEntrySchema.index(
  { businessId: 1, sourceType: 1, sourceId: 1 },
  {
    unique: true,
    sparse: true,
    partialFilterExpression: { sourceId: { $type: "objectId" } }
  }
);
journalEntrySchema.index({ businessId: 1, date: -1, status: 1 });

journalEntrySchema.pre("validate", function validateBalance(next) {
  if (!Array.isArray(this.lines) || this.lines.length < 2) {
    return next(new Error("A journal entry must contain at least two lines"));
  }

  let totalDebit = 0;
  let totalCredit = 0;

  for (const line of this.lines) {
    if (!Number.isInteger(line.debit) || !Number.isInteger(line.credit)) {
      return next(new Error("Journal amounts must be integer paise"));
    }
    if (line.debit < 0 || line.credit < 0) {
      return next(new Error("Journal amounts cannot be negative"));
    }
    if ((line.debit > 0 && line.credit > 0) ||
        (line.debit === 0 && line.credit === 0)) {
      return next(new Error("Each journal line must contain debit or credit, not both"));
    }
    totalDebit += line.debit;
    totalCredit += line.credit;
  }

  if (totalDebit !== totalCredit) {
    return next(new Error("Total debit must equal total credit"));
  }

  next();
});

journalEntrySchema.pre("save", async function preventPostedMutation(next) {
  if (this.isNew) {
    return next();
  }

  const original = await this.constructor.findOne({
    _id: this._id
  }).lean();

  if (original?.status === "posted") {
    const isApprovedReversal =
      this.status === "reversed" && this.reversedEntryId;
    if (!isApprovedReversal) {
      return next(new Error("Posted journal entries are immutable"));
    }
  } else if (original?.status === "reversed") {
    return next(new Error("Reversed journal entries are immutable"));
  }

  next();
});

journalEntrySchema.pre(
  ["findOneAndUpdate", "updateOne", "deleteOne", "findOneAndDelete"],
  async function preventPostedQueryMutation(next) {
    const existing = await this.model.findOne(this.getQuery()).lean();
    if (existing?.status === "posted" || existing?.status === "reversed") {
      return next(new Error("Posted and reversed journal entries are immutable"));
    }
    next();
  }
);

export const JournalEntry = mongoose.model("JournalEntry", journalEntrySchema);
