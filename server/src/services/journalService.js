import mongoose from "mongoose";
import { Account } from "../models/Account.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { ApiError } from "../utils/ApiError.js";
import { nextDocumentNumber } from "../utils/numbering.js";

async function validateAccounts(businessId, lines) {
  const accountIds = [...new Set(lines.map((line) => line.accountId))];
  const accounts = await Account.find({
    _id: { $in: accountIds },
    businessId,
    isActive: true
  }).select("_id");

  if (accounts.length !== accountIds.length) {
    throw new ApiError(
      400,
      "One or more accounts are invalid or inactive"
    );
  }
}

export async function createJournal(businessId, userId, data) {
  if (data.sourceId) {
    const existing = await JournalEntry.findOne({
      businessId,
      sourceType: data.sourceType || "manual",
      sourceId: data.sourceId
    });

    if (existing) {
      return existing;
    }
  }

  await validateAccounts(businessId, data.lines);

  const entryNumber = await nextDocumentNumber(
    JournalEntry,
    businessId,
    "entryNumber",
    `JE-${new Date().getUTCFullYear()}-`
  );
  const shouldPost = data.status !== "draft";
  const entry = await JournalEntry.create({
    businessId,
    entryNumber,
    date: data.date,
    description: data.description,
    sourceType: data.sourceType || "manual",
    sourceId: data.sourceId || null,
    postingType: data.postingType || "manual",
    status: shouldPost ? "posted" : "draft",
    lines: data.lines,
    createdBy: userId,
    postedBy: shouldPost ? userId : null,
    postedAt: shouldPost ? new Date() : null
  });

  return entry;
}

export async function listJournalEntries(businessId, query = {}) {
  const filter = { businessId };

  if (query.status) {
    filter.status = query.status;
  }
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }

  return JournalEntry.find(filter)
    .populate("lines.accountId", "code name type")
    .sort({ date: -1, createdAt: -1 })
    .lean();
}

export async function reverseJournal(businessId, userId, journalId) {
  const original = await JournalEntry.findOne({
    _id: journalId,
    businessId
  });

  if (!original) {
    throw new ApiError(404, "Journal entry not found");
  }
  if (original.status !== "posted") {
    throw new ApiError(400, "Only posted journal entries can be reversed");
  }
  if (original.reversedEntryId) {
    const existing = await JournalEntry.findById(original.reversedEntryId);
    return existing;
  }

  const session = await mongoose.startSession();

  try {
    let reversal;

    await session.withTransaction(async () => {
      reversal = await JournalEntry.create(
        [
          {
            businessId,
            entryNumber: await nextDocumentNumber(
              JournalEntry,
              businessId,
              "entryNumber",
              `JE-${new Date().getUTCFullYear()}-`
            ),
            date: new Date(),
            description: `Reversal of ${original.entryNumber}: ${original.description}`,
            sourceType: "journal-reversal",
            sourceId: original._id,
            postingType: "automatic",
            status: "posted",
            lines: original.lines.map((line) => ({
              accountId: line.accountId,
              debit: line.credit,
              credit: line.debit,
              description: `Reversal: ${line.description || ""}`,
              partyId: line.partyId
            })),
            createdBy: userId,
            postedBy: userId,
            postedAt: new Date()
          }
        ],
        { session }
      ).then((entries) => entries[0]);

      original.status = "reversed";
      original.reversedEntryId = reversal._id;
      await original.save({ session });
    });

    return reversal;
  } catch (error) {
    if (error.message?.includes("Transaction numbers")) {
      reversal = await JournalEntry.create({
        businessId,
        entryNumber: await nextDocumentNumber(
          JournalEntry,
          businessId,
          "entryNumber",
          `JE-${new Date().getUTCFullYear()}-`
        ),
        date: new Date(),
        description: `Reversal of ${original.entryNumber}: ${original.description}`,
        sourceType: "journal-reversal",
        sourceId: original._id,
        postingType: "automatic",
        status: "posted",
        lines: original.lines.map((line) => ({
          accountId: line.accountId,
          debit: line.credit,
          credit: line.debit,
          description: `Reversal: ${line.description || ""}`,
          partyId: line.partyId
        })),
        createdBy: userId,
        postedBy: userId,
        postedAt: new Date()
      });

      original.status = "reversed";
      original.reversedEntryId = reversal._id;
      await original.save();
      return reversal;
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
