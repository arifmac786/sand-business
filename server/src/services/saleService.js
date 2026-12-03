import mongoose from "mongoose";
import { Sale } from "../models/Sale.js";
import { Party } from "../models/Party.js";
import { Account } from "../models/Account.js";
import { Business } from "../models/Business.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { StockMovement } from "../models/StockMovement.js";
import { StockLot } from "../models/StockLot.js";
import { ApiError } from "../utils/ApiError.js";
import {
  getStockReport,
  getWeightedAverageCostPaise,
  ensureStockLotsInitialized
} from "./inventoryService.js";

async function nextJournalNumber(businessId) {
  const count = await JournalEntry.countDocuments({ businessId });
  const year = new Date().getUTCFullYear();
  return `JE-${year}-${String(count + 1).padStart(6, "0")}`;
}

async function nextSaleInvoiceNumber(businessId, session) {
  const year = new Date().getUTCFullYear();

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const business = await Business.findByIdAndUpdate(
      businessId,
      { $inc: { saleInvoiceSequence: 1 } },
      { new: true, session }
    );
    if (!business) throw new ApiError(404, "Business not found");

    const invoiceNumber =
      `SALE-${year}-${String(business.saleInvoiceSequence).padStart(6, "0")}`;
    const duplicate = await Sale.exists({ businessId, invoiceNumber }).session(session);
    if (!duplicate) return invoiceNumber;
  }

  throw new ApiError(409, "Unable to generate a unique sale invoice number");
}

export async function createSale(businessId, userId, data) {
  await ensureStockLotsInitialized(businessId);

  const customer = await Party.findOne({
    _id: data.customerId,
    businessId,
    isActive: true
  });

  if (!customer ||
      (customer.partyType !== "Customer" && customer.partyType !== "Both")) {
    throw new ApiError(400, "A valid active customer is required");
  }

  const items = data.items.map((item) => ({
    description: item.description || "Sand",
    stockLotId: item.stockLotId,
    quantity: item.quantity,
    unit: item.unit.toUpperCase(),
    baseQuantity: item.baseQuantity,
    rate: item.rate,
    amount: item.quantity * item.rate
  }));

  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
  if (!Number.isSafeInteger(totalAmount) || totalAmount <= 0) {
    throw new ApiError(
      400,
      "Sale total must be positive and within the supported range"
    );
  }
  if (data.receivedAmount > totalAmount) {
    throw new ApiError(400, "Received amount cannot exceed sale total");
  }

  if (data.invoiceNumber) {
    const duplicate = await Sale.exists({
      businessId,
      invoiceNumber: data.invoiceNumber
    });
    if (duplicate) {
      throw new ApiError(409, "A sale with this invoice number exists");
    }
  }

  const dueAmount = totalAmount - data.receivedAmount;
  const paymentStatus =
    dueAmount === 0 ? "Paid" : data.receivedAmount > 0 ? "Partial" : "Unpaid";

  let receiptAccount = null;
  if (data.receivedAmount > 0) {
    if (!data.receiptAccountId) {
      throw new ApiError(400, "Receipt account is required for received sales");
    }
    receiptAccount = await Account.findOne({
      _id: data.receiptAccountId,
      businessId,
      isActive: true,
      type: "Asset"
    });
    if (!receiptAccount) {
      throw new ApiError(400, "A valid active receipt account is required");
    }
  }

  const baseQuantity = items.reduce(
    (sum, item) => sum + item.baseQuantity,
    0
  );
  const business = await Business.findById(businessId).lean();
  const stock = await getStockReport(businessId);

  if (stock.baseQuantity < baseQuantity && !business?.allowNegativeStock) {
    throw new ApiError(
      400,
      `Insufficient stock. Available: ${stock.baseQuantity}, required: ${baseQuantity}`
    );
  }

  const averageCost =
    await getWeightedAverageCostPaise(businessId, data.saleDate);
  const cogsAmount = averageCost * baseQuantity;
  if (!Number.isSafeInteger(cogsAmount)) {
    throw new ApiError(400, "Sale cost is outside the supported range");
  }

  const [salesAccount, receivableAccount, inventoryAccount, cogsAccount] =
    await Promise.all([
      Account.findOne({ businessId, code: "4001", isActive: true }),
      Account.findOne({ businessId, code: "1101", isActive: true }),
      Account.findOne({ businessId, code: "1201", isActive: true }),
      Account.findOne({ businessId, code: "5001", isActive: true })
    ]);

  if (!salesAccount || !receivableAccount ||
      !inventoryAccount || !cogsAccount) {
    throw new ApiError(400, "Seed the chart of accounts before selling");
  }

  const saleData = {
    businessId,
    invoiceNumber: data.invoiceNumber || "",
    customerId: customer._id,
    saleDate: data.saleDate,
    vehicleNumber: data.vehicleNumber || "",
    items,
    totalAmount,
    receivedAmount: data.receivedAmount,
    dueAmount,
    paymentStatus,
    receiptAccountId: receiptAccount?._id || null,
    notes: data.notes || "",
    createdBy: userId
  };

  const journalLines = [];
  if (data.receivedAmount > 0) {
    journalLines.push({
      accountId: receiptAccount._id,
      debit: data.receivedAmount,
      credit: 0,
      description: "Cash received from customer",
      partyId: customer._id
    });
  }
  if (dueAmount > 0) {
    journalLines.push({
      accountId: receivableAccount._id,
      debit: dueAmount,
      credit: 0,
      description: "Customer receivable",
      partyId: customer._id
    });
  }
  journalLines.push({
    accountId: salesAccount._id,
    debit: 0,
    credit: totalAmount,
    description: "Sand sales",
    partyId: customer._id
  });
  if (cogsAmount > 0) {
    journalLines.push(
      {
        accountId: cogsAccount._id,
        debit: cogsAmount,
        credit: 0,
        description: "Cost of goods sold",
        partyId: customer._id
      },
      {
        accountId: inventoryAccount._id,
        debit: 0,
        credit: cogsAmount,
        description: "Inventory reduction",
        partyId: customer._id
      }
    );
  }

  const session = await mongoose.startSession();
  let sale;

  try {
    await session.withTransaction(async () => {
      const invoiceNumber =
        data.invoiceNumber || await nextSaleInvoiceNumber(businessId, session);
      if (data.invoiceNumber) {
        const duplicate = await Sale.exists({
          businessId,
          invoiceNumber
        }).session(session);
        if (duplicate) {
          throw new ApiError(409, "A sale with this invoice number exists");
        }
      }

      const requestedByLot = new Map();
      for (const item of items) {
        const key = String(item.stockLotId);
        requestedByLot.set(
          key,
          (requestedByLot.get(key) || 0) + item.baseQuantity
        );
      }
      for (const [stockLotId, requestedQuantity] of requestedByLot) {
        const lot = await StockLot.findOneAndUpdate(
          {
            _id: stockLotId,
            businessId,
            date: { $lte: data.saleDate },
            availableBaseQuantity: { $gte: requestedQuantity }
          },
          { $inc: { availableBaseQuantity: -requestedQuantity } },
          { new: true, session }
        );
        if (!lot) {
          throw new ApiError(
            409,
            "Selected stock item no longer has enough quantity; refresh and try again"
          );
        }
        for (const item of items) {
          if (String(item.stockLotId) === stockLotId) {
            item.description = lot.description;
            item.unit = lot.unitCode;
          }
        }
      }

      saleData.invoiceNumber = invoiceNumber;
      saleData.items = items;
      [sale] = await Sale.create([saleData], { session });

      await JournalEntry.create(
        [{
          businessId,
          entryNumber: await nextJournalNumber(businessId),
          date: data.saleDate,
          description: `Sale ${sale.invoiceNumber} - ${customer.name}`,
          sourceType: "sale",
          sourceId: sale._id,
          postingType: "automatic",
          status: "posted",
          lines: journalLines,
          createdBy: userId,
          postedBy: userId,
          postedAt: new Date()
        }],
        { session }
      );

      await StockMovement.create(
        [{
          businessId,
          movementType: "SALE",
          sourceType: "sale",
          sourceId: sale._id,
          date: data.saleDate,
          unitCode: items[0].unit,
          quantity: -items.reduce((sum, item) => sum + item.quantity, 0),
          baseQuantity: -baseQuantity,
          costPaisePerBaseUnit: averageCost,
          amountPaise: cogsAmount,
          description: `Sale ${sale.invoiceNumber}`,
          createdBy: userId
        }],
        { session }
      );
    });
  } catch (error) {
    if (error.message?.includes("Transaction numbers")) {
      throw new ApiError(
        503,
        "Sale posting requires a replica-set MongoDB deployment"
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return sale;
}

export async function listSales(businessId, query = {}) {
  const filter = { businessId };
  if (query.customerId) filter.customerId = query.customerId;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.from || query.to) {
    filter.saleDate = {};
    if (query.from) filter.saleDate.$gte = new Date(query.from);
    if (query.to) filter.saleDate.$lte = new Date(query.to);
  }

  return Sale.find(filter)
    .populate("customerId", "name phone partyType")
    .sort({ saleDate: -1, createdAt: -1 })
    .lean();
}
