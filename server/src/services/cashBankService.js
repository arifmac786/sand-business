import mongoose from "mongoose";
import { Account } from "../models/Account.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { CashBankTransaction } from "../models/CashBankTransaction.js";
import { ApiError } from "../utils/ApiError.js";

async function nextTransactionNumber(businessId) {
  const count = await CashBankTransaction.countDocuments({ businessId });
  const year = new Date().getUTCFullYear();
  return `CB-${year}-${String(count + 1).padStart(6, "0")}`;
}

async function nextJournalNumber(businessId) {
  const count = await JournalEntry.countDocuments({ businessId });
  const year = new Date().getUTCFullYear();
  return `JE-${year}-${String(count + 1).padStart(6, "0")}`;
}

export async function createTransfer(businessId, userId, data) {
  const [fromAccount, toAccount] = await Promise.all([
    Account.findOne({
      _id: data.fromAccountId,
      businessId,
      isActive: true,
      type: "Asset"
    }),
    Account.findOne({
      _id: data.toAccountId,
      businessId,
      isActive: true,
      type: "Asset"
    })
  ]);

  if (!fromAccount || !toAccount) {
    throw new ApiError(400, "Both transfer accounts must be valid active assets");
  }

  const session = await mongoose.startSession();
  let transaction;

  try {
    await session.withTransaction(async () => {
      [transaction] = await CashBankTransaction.create(
        [{
          businessId,
          transactionNumber: await nextTransactionNumber(businessId),
          transactionType: "Transfer",
          fromAccountId: fromAccount._id,
          toAccountId: toAccount._id,
          amount: data.amount,
          date: data.date,
          referenceNumber: data.referenceNumber || "",
          description:
            data.description ||
            `Transfer ${fromAccount.name} to ${toAccount.name}`,
          createdBy: userId
        }],
        { session }
      );

      await JournalEntry.create(
        [{
          businessId,
          entryNumber: await nextJournalNumber(businessId),
          date: data.date,
          description:
            data.description ||
            `Transfer ${fromAccount.name} to ${toAccount.name}`,
          sourceType: "cash-bank-transfer",
          sourceId: transaction._id,
          postingType: "automatic",
          status: "posted",
          lines: [
            {
              accountId: toAccount._id,
              debit: data.amount,
              credit: 0,
              description: "Transfer received"
            },
            {
              accountId: fromAccount._id,
              debit: 0,
              credit: data.amount,
              description: "Transfer sent"
            }
          ],
          createdBy: userId,
          postedBy: userId,
          postedAt: new Date()
        }],
        { session }
      );
    });
  } catch (error) {
    if (!error.message?.includes("Transaction numbers")) {
      throw error;
    }

    throw new ApiError(
      503,
      "Cash and bank posting requires a replica-set MongoDB deployment"
    );
  } finally {
    await session.endSession();
  }

  return transaction;
}

export async function getCashBankBook(businessId, accountCode, query = {}) {
  const account = await Account.findOne({
    businessId,
    code: accountCode,
    isActive: true
  }).lean();

  if (!account) {
    return null;
  }

  const filter = {
    businessId,
    status: "posted",
    "lines.accountId": account._id
  };

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }

  const entries = await JournalEntry.find(filter)
    .sort({ date: 1, createdAt: 1 })
    .lean();

  let balance = 0;
  const transactions = entries.map((entry) => {
    const line = entry.lines.find(
      (item) => String(item.accountId) === String(account._id)
    );
    balance += line.debit - line.credit;
    return {
      journalId: entry._id,
      entryNumber: entry.entryNumber,
      date: entry.date,
      description: entry.description,
      debit: line.debit,
      credit: line.credit,
      balance
    };
  });

  return {
    account,
    openingBalance: 0,
    transactions,
    closingBalance: balance
  };
}
