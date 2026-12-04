import mongoose from "mongoose";
import { Payment } from "../models/Payment.js";
import { Party } from "../models/Party.js";
import { Account } from "../models/Account.js";
import { Purchase } from "../models/Purchase.js";
import { Sale } from "../models/Sale.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { ApiError } from "../utils/ApiError.js";
import { buildPaymentJournalLines } from "./paymentJournal.js";

async function nextPaymentNumber(businessId) {
  const year = new Date().getUTCFullYear();
  const prefix = `PAY-${year}-`;
  const latest = await Payment.findOne({
    businessId,
    paymentNumber: { $regex: `^${prefix}\\d{6}$` }
  })
    .sort({ paymentNumber: -1 })
    .select("paymentNumber")
    .lean();
  const sequence = latest
    ? Number(latest.paymentNumber.slice(prefix.length)) + 1
    : 1;
  return `${prefix}${String(sequence).padStart(6, "0")}`;
}

async function nextJournalNumber(businessId) {
  const year = new Date().getUTCFullYear();
  const prefix = `JE-${year}-`;
  const latest = await JournalEntry.findOne({
    businessId,
    entryNumber: { $regex: `^${prefix}\\d{6}$` }
  })
    .sort({ entryNumber: -1 })
    .select("entryNumber")
    .lean();
  const sequence = latest
    ? Number(latest.entryNumber.slice(prefix.length)) + 1
    : 1;
  return `${prefix}${String(sequence).padStart(6, "0")}`;
}

function isNumberingConflict(error) {
  const fields = Object.keys(error.keyPattern || {});
  return error.code === 11000 &&
    (fields.includes("paymentNumber") || fields.includes("entryNumber"));
}

export async function createPayment(businessId, userId, data) {
  const party = await Party.findOne({
    _id: data.partyId,
    businessId,
    isActive: true
  });
  if (!party) {
    throw new ApiError(404, "Party not found");
  }
  if (data.partyType === "Supplier" &&
      party.partyType !== "Supplier" &&
      party.partyType !== "Both") {
    throw new ApiError(400, "Party is not a supplier");
  }
  if (data.partyType === "Customer" &&
      party.partyType !== "Customer" &&
      party.partyType !== "Both") {
    throw new ApiError(400, "Party is not a customer");
  }

  const account = await Account.findOne({
    _id: data.accountId,
    businessId,
    isActive: true,
    type: "Asset"
  });
  if (!account) {
    throw new ApiError(400, "A valid active asset account is required");
  }

  if (data.referenceNumber) {
    const duplicate = await Payment.exists({
      businessId,
      referenceNumber: data.referenceNumber
    });
    if (duplicate) {
      throw new ApiError(409, "A payment with this reference already exists");
    }
  }

  const requestedAllocations = data.allocations || [];
  const allocationTotals = new Map();
  for (const allocation of requestedAllocations) {
    if (data.partyType === "Supplier" &&
        allocation.invoiceType !== "Purchase") {
      throw new ApiError(400, "Supplier payments require purchase allocations");
    }
    if (data.partyType === "Customer" &&
        allocation.invoiceType !== "Sale") {
      throw new ApiError(400, "Customer receipts require sale allocations");
    }

    const allocationKey = `${allocation.invoiceType}:${allocation.invoiceId}`;
    allocationTotals.set(
      allocationKey,
      (allocationTotals.get(allocationKey) || 0) + allocation.amount
    );
  }

  const allocations = [...allocationTotals].map(([key, amount]) => {
    const [invoiceType, invoiceId] = key.split(":");
    return { invoiceType, invoiceId, amount };
  });

  let allocated = 0;
  for (const allocation of allocations) {
    const model = allocation.invoiceType === "Purchase" ? Purchase : Sale;
    const invoice = await model.findOne({
      _id: allocation.invoiceId,
      businessId,
      ...(allocation.invoiceType === "Purchase"
        ? { supplierId: party._id }
        : { customerId: party._id })
    });
    if (!invoice) {
      throw new ApiError(404, "Allocated invoice not found");
    }

    if (allocation.amount > invoice.dueAmount) {
      throw new ApiError(
        400,
        "Payment allocation exceeds the remaining invoice balance"
      );
    }
    allocated += allocation.amount;
  }

  if (allocated > data.amount) {
    throw new ApiError(400, "Total allocations exceed payment amount");
  }

  const advanceAmount = data.amount - allocated;

  const session = await mongoose.startSession();
  let payment;

  try {
    let attempts = 0;
    while (true) {
      try {
        await session.withTransaction(async () => {
          [payment] = await Payment.create(
            [{
              businessId,
              paymentNumber: await nextPaymentNumber(businessId),
              partyId: party._id,
              partyType: data.partyType,
              accountId: account._id,
              amount: data.amount,
              paymentDate: data.paymentDate,
              referenceNumber: data.referenceNumber || "",
              note: data.note || "",
              allocations,
              advanceAmount,
              createdBy: userId
            }],
            { session }
          );

          for (const allocation of allocations) {
            const model =
              allocation.invoiceType === "Purchase" ? Purchase : Sale;
            const invoice = await model.findOne({
              _id: allocation.invoiceId,
              businessId
            }).session(session);

            if (!invoice || invoice.dueAmount < allocation.amount) {
              throw new ApiError(
                409,
                "Invoice balance changed; refresh and try again"
              );
            }

            if (allocation.invoiceType === "Purchase") {
              invoice.paidAmount += allocation.amount;
              invoice.dueAmount -= allocation.amount;
              invoice.paymentStatus =
                invoice.dueAmount === 0
                  ? "Paid"
                  : invoice.paidAmount > 0
                    ? "Partial"
                    : "Unpaid";
            } else {
              invoice.receivedAmount += allocation.amount;
              invoice.dueAmount -= allocation.amount;
              invoice.paymentStatus =
                invoice.dueAmount === 0
                  ? "Paid"
                  : invoice.receivedAmount > 0
                    ? "Partial"
                    : "Unpaid";
            }
            await invoice.save({ session });
          }

          const [payableAccount, supplierAdvanceAccount, receivableAccount, customerAdvanceAccount] =
            await Promise.all([
              allocated > 0 && data.partyType === "Supplier"
                ? Account.findOne({ businessId, code: "2001" }).session(session)
                : null,
              advanceAmount > 0 && data.partyType === "Supplier"
                ? Account.findOne({ businessId, code: "1301" }).session(session)
                : null,
              allocated > 0 && data.partyType === "Customer"
                ? Account.findOne({ businessId, code: "1101" }).session(session)
                : null,
              advanceAmount > 0 && data.partyType === "Customer"
                ? Account.findOne({ businessId, code: "2002" }).session(session)
                : null
            ]);

          const lines = buildPaymentJournalLines({
            partyType: data.partyType,
            amount: data.amount,
            allocated,
            advanceAmount,
            partyId: party._id,
            cashAccountId: account._id,
            payableAccountId: payableAccount?._id,
            supplierAdvanceAccountId: supplierAdvanceAccount?._id,
            receivableAccountId: receivableAccount?._id,
            customerAdvanceAccountId: customerAdvanceAccount?._id
          });

          await JournalEntry.create(
            [{
              businessId,
              entryNumber: await nextJournalNumber(businessId),
              date: data.paymentDate,
              description: `${data.partyType} ${data.partyType === "Supplier" ? "payment" : "receipt"} ${payment.paymentNumber}`,
              sourceType: "payment",
              sourceId: payment._id,
              postingType: "automatic",
              status: "posted",
              lines,
              createdBy: userId,
              postedBy: userId,
              postedAt: new Date()
            }],
            { session }
          );
        });
        break;
      } catch (error) {
        if (!isNumberingConflict(error)) {
          throw error;
        }
        attempts += 1;
        if (attempts >= 3) {
          throw new ApiError(
            409,
            "Payment numbering conflict; please retry the payment"
          );
        }
      }
    }
  } catch (error) {
    if (!error.message?.includes("Transaction numbers")) {
      throw error;
    }

    throw new ApiError(
      503,
      "Payment posting requires a replica-set MongoDB deployment"
    );
  } finally {
    await session.endSession();
  }

  return payment;
}

export async function listPayments(businessId) {
  return Payment.find({ businessId })
    .populate("partyId", "name partyType")
    .populate("accountId", "code name")
    .sort({ paymentDate: -1, createdAt: -1 })
    .lean();
}
