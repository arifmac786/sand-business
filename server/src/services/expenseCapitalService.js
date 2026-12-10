import mongoose from "mongoose";
import { Expense } from "../models/Expense.js";
import { CapitalTransaction } from "../models/CapitalTransaction.js";
import { Account } from "../models/Account.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { ApiError } from "../utils/ApiError.js";
import { nextDocumentNumber } from "../utils/numbering.js";

function expenseAccountCode(category) {
  if (category === "Transport" || category === "Fuel" ||
      category === "Loading" || category === "Unloading") {
    return "5002";
  }
  if (category === "Labour") return "5003";
  if (category === "Office" || category === "Rent") return "5004";
  return "5005";
}

export async function createExpense(businessId, userId, data) {
  const paymentAccount = await Account.findOne({
    _id: data.paymentAccountId,
    businessId,
    isActive: true,
    type: "Asset"
  });
  if (!paymentAccount) {
    throw new ApiError(400, "A valid active payment account is required");
  }

  const expenseAccount = await Account.findOne({
    businessId,
    code: expenseAccountCode(data.category),
    isActive: true
  });
  if (!expenseAccount) {
    throw new ApiError(400, "Seed the chart of accounts before adding expenses");
  }

  const session = await mongoose.startSession();
  let expense;

  try {
    await session.withTransaction(async () => {
      [expense] = await Expense.create(
        [{
          businessId,
          expenseNumber: await nextDocumentNumber(
            Expense,
            businessId,
            "expenseNumber",
            `EXP-${new Date().getUTCFullYear()}-`
          ),
          category: data.category,
          amount: data.amount,
          paymentAccountId: paymentAccount._id,
          expenseDate: data.expenseDate,
          description: data.description,
          attachmentUrl: data.attachmentUrl || "",
          createdBy: userId
        }],
        { session }
      );

      await JournalEntry.create(
        [{
          businessId,
          entryNumber: await nextDocumentNumber(
            JournalEntry,
            businessId,
            "entryNumber",
            `JE-${new Date().getUTCFullYear()}-`
          ),
          date: data.expenseDate,
          description: `Expense ${expense.expenseNumber}: ${data.description}`,
          sourceType: "expense",
          sourceId: expense._id,
          postingType: "automatic",
          status: "posted",
          lines: [
            {
              accountId: expenseAccount._id,
              debit: data.amount,
              credit: 0,
              description: data.description
            },
            {
              accountId: paymentAccount._id,
              debit: 0,
              credit: data.amount,
              description: "Expense payment"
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
      "Expense posting requires a replica-set MongoDB deployment"
    );
  } finally {
    await session.endSession();
  }

  return expense;
}

export async function listExpenses(businessId) {
  return Expense.find({ businessId })
    .populate("paymentAccountId", "code name")
    .sort({ expenseDate: -1, createdAt: -1 })
    .lean();
}

export async function createCapitalTransaction(businessId, userId, data) {
  const cashAccount = await Account.findOne({
    _id: data.accountId,
    businessId,
    isActive: true,
    type: "Asset"
  });
  if (!cashAccount) {
    throw new ApiError(400, "A valid active cash/bank account is required");
  }

  const equityCode =
    data.transactionType === "CapitalContribution" ? "3001" : "3002";
  const equityAccount = await Account.findOne({
    businessId,
    code: equityCode,
    isActive: true
  });
  if (!equityAccount) {
    throw new ApiError(400, "Seed the chart of accounts before capital transactions");
  }

  const session = await mongoose.startSession();
  let transaction;
  const transactionPrefix =
    data.transactionType === "CapitalContribution" ? "CAP" : "DRAW";

  try {
    await session.withTransaction(async () => {
      [transaction] = await CapitalTransaction.create(
        [{
          businessId,
          transactionNumber: await nextDocumentNumber(
            CapitalTransaction,
            businessId,
            "transactionNumber",
            `${transactionPrefix}-${new Date().getUTCFullYear()}-`
          ),
          transactionType: data.transactionType,
          accountId: cashAccount._id,
          amount: data.amount,
          date: data.date,
          description:
            data.description ||
            (data.transactionType === "CapitalContribution"
              ? "Owner capital contribution"
              : "Owner drawings"),
          createdBy: userId
        }],
        { session }
      );

      const isContribution =
        data.transactionType === "CapitalContribution";

      await JournalEntry.create(
        [{
          businessId,
          entryNumber: await nextDocumentNumber(
            JournalEntry,
            businessId,
            "entryNumber",
            `JE-${new Date().getUTCFullYear()}-`
          ),
          date: data.date,
          description: transaction.description,
          sourceType: "capital",
          sourceId: transaction._id,
          postingType: "automatic",
          status: "posted",
          lines: isContribution
            ? [
                {
                  accountId: cashAccount._id,
                  debit: data.amount,
                  credit: 0
                },
                {
                  accountId: equityAccount._id,
                  debit: 0,
                  credit: data.amount
                }
              ]
            : [
                {
                  accountId: equityAccount._id,
                  debit: data.amount,
                  credit: 0
                },
                {
                  accountId: cashAccount._id,
                  debit: 0,
                  credit: data.amount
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
      "Capital posting requires a replica-set MongoDB deployment"
    );
  } finally {
    await session.endSession();
  }

  return transaction;
}
