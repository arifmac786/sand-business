import mongoose from "mongoose";
import { Purchase } from "../models/Purchase.js";
import { Party } from "../models/Party.js";
import { Account } from "../models/Account.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { StockMovement } from "../models/StockMovement.js";
import { StockLot } from "../models/StockLot.js";
import { ApiError } from "../utils/ApiError.js";
import { nextDocumentNumber } from "../utils/numbering.js";
import { assertWithinOwnerCapital } from "./purchaseFunding.js";
import { ensureStockLotsInitialized } from "./inventoryService.js";

export async function createPurchase(businessId, userId, data) {
  const supplier = await Party.findOne({
    _id: data.supplierId,
    businessId,
    isActive: true
  });

  if (!supplier ||
      (supplier.partyType !== "Supplier" && supplier.partyType !== "Both")) {
    throw new ApiError(400, "A valid active supplier is required");
  }

  const items = data.items.map((item) => ({
    description: item.description || "Sand",
    quantity: item.quantity,
    unit: item.unit.toUpperCase(),
    baseQuantity: item.baseQuantity,
    rate: item.rate,
    amount: Math.round(item.quantity * item.rate)
  }));

  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
  if (!Number.isSafeInteger(totalAmount) || totalAmount <= 0) {
    throw new ApiError(
      400,
      "Purchase total must be positive and within the supported range"
    );
  }
  if (data.paidAmount > totalAmount) {
    throw new ApiError(400, "Paid amount cannot exceed purchase total");
  }

  const dueAmount = totalAmount - data.paidAmount;
  const paymentStatus =
    dueAmount === 0 ? "Paid" : data.paidAmount > 0 ? "Partial" : "Unpaid";

  if (data.paidAmount > 0 && !data.paymentAccountId) {
    throw new ApiError(400, "Payment account is required for paid purchases");
  }

  if (data.paidAmount > 0) {
    const ownerCapitalAccount = await Account.findOne({
      businessId,
      code: "3001",
      isActive: true
    });

    if (!ownerCapitalAccount) {
      throw new ApiError(
        400,
        "Seed the chart of accounts before checking Owner Capital"
      );
    }

    const [capitalTotals] = await JournalEntry.aggregate([
      { $match: { businessId, status: "posted" } },
      { $unwind: "$lines" },
      { $match: { "lines.accountId": ownerCapitalAccount._id } },
      {
        $group: {
          _id: null,
          debit: { $sum: "$lines.debit" },
          credit: { $sum: "$lines.credit" }
        }
      }
    ]);

    assertWithinOwnerCapital(data.paidAmount, capitalTotals || {});
  }

  let paymentAccount = null;
  if (data.paymentAccountId) {
    paymentAccount = await Account.findOne({
      _id: data.paymentAccountId,
      businessId,
      isActive: true,
      type: "Asset"
    });
    if (!paymentAccount) {
      throw new ApiError(400, "A valid active payment account is required");
    }
  }

  const inventoryAccount = await Account.findOne({
    businessId,
    code: "1201",
    isActive: true
  });
  const payableAccount = await Account.findOne({
    businessId,
    code: "2001",
    isActive: true
  });

  if (!inventoryAccount || !payableAccount) {
    throw new ApiError(400, "Seed the chart of accounts before purchasing");
  }

  if (data.invoiceNumber) {
    const duplicate = await Purchase.exists({
      businessId,
      invoiceNumber: data.invoiceNumber
    });
    if (duplicate) {
      throw new ApiError(409, "A purchase with this invoice number exists");
    }
  }

  const purchaseNumber = await nextDocumentNumber(
    Purchase,
    businessId,
    "purchaseNumber",
    `PUR-${new Date().getUTCFullYear()}-`
  );
  const basePurchaseData = {
    businessId,
    purchaseNumber,
    supplierId: supplier._id,
    purchaseDate: data.purchaseDate,
    invoiceNumber: data.invoiceNumber || "",
    vehicleNumber: data.vehicleNumber || "",
    unloadingPlace: data.unloadingPlace || "",
    items,
    totalAmount,
    paidAmount: data.paidAmount,
    dueAmount,
    paymentStatus,
    paymentAccountId: paymentAccount?._id || null,
    notes: data.notes || "",
    createdBy: userId
  };

  await ensureStockLotsInitialized(businessId);

  const journalLines = [
    {
      accountId: inventoryAccount._id,
      debit: totalAmount,
      credit: 0,
      description: "Purchase of sand",
      partyId: supplier._id
    }
  ];

  if (data.paidAmount > 0) {
    journalLines.push({
      accountId: paymentAccount._id,
      debit: 0,
      credit: data.paidAmount,
      description: "Cash paid to supplier",
      partyId: supplier._id
    });
  }

  if (dueAmount > 0) {
    journalLines.push({
      accountId: payableAccount._id,
      debit: 0,
      credit: dueAmount,
      description: "Supplier payable",
      partyId: supplier._id
    });
  }

  const baseQuantity = items.reduce(
    (sum, item) => sum + item.baseQuantity,
    0
  );
  const session = await mongoose.startSession();
  let purchase;

  try {
    await session.withTransaction(async () => {
      [purchase] = await Purchase.create([basePurchaseData], { session });

      await JournalEntry.create(
        [{
          businessId,
          entryNumber: await nextDocumentNumber(
            JournalEntry,
            businessId,
            "entryNumber",
            `JE-${new Date().getUTCFullYear()}-`
          ),
          date: data.purchaseDate,
          description: `Purchase ${purchase.purchaseNumber} - ${supplier.name}`,
          sourceType: "purchase",
          sourceId: purchase._id,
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
          movementType: "PURCHASE",
          sourceType: "purchase",
          sourceId: purchase._id,
          date: data.purchaseDate,
          unitCode: items[0].unit,
          quantity: items.reduce((sum, item) => sum + item.quantity, 0),
          baseQuantity,
          costPaisePerBaseUnit:
            baseQuantity > 0 ? Math.floor(totalAmount / baseQuantity) : 0,
          amountPaise: totalAmount,
          description: `Purchase ${purchase.purchaseNumber}`,
          createdBy: userId
        }],
        { session }
      );

      await StockLot.create(
        items.map((item, sourceItemIndex) => ({
          businessId,
          sourceType: "purchase",
          sourceId: purchase._id,
          sourceItemIndex,
          purchaseNumber: purchase.purchaseNumber,
          invoiceNumber: purchase.invoiceNumber || purchase.purchaseNumber,
          supplierId: supplier._id,
          description: item.description,
          unitCode: item.unit,
          receivedBaseQuantity: item.baseQuantity,
          availableBaseQuantity: item.baseQuantity,
          date: data.purchaseDate
        })),
        { session }
      );
    });
  } catch (error) {
    if (error.message?.includes("Transaction numbers")) {
      throw new ApiError(
        503,
        "Purchase posting requires a replica-set MongoDB deployment"
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return purchase;
}

export async function updatePurchaseInvoiceNumber(
  businessId,
  purchaseId,
  invoiceNumber
) {
  const session = await mongoose.startSession();
  let purchase;

  try {
    await session.withTransaction(async () => {
      purchase = await Purchase.findOne({
        _id: purchaseId,
        businessId
      }).session(session);

      if (!purchase) {
        throw new ApiError(404, "Purchase not found");
      }

      if (invoiceNumber) {
        const duplicate = await Purchase.exists({
          businessId,
          invoiceNumber,
          _id: { $ne: purchase._id }
        }).session(session);

        if (duplicate) {
          throw new ApiError(
            409,
            "A purchase with this invoice number already exists"
          );
        }
      }

      purchase.invoiceNumber = invoiceNumber;
      await purchase.save({ session });

      await StockLot.updateMany(
        {
          businessId,
          sourceType: "purchase",
          sourceId: purchase._id
        },
        {
          $set: {
            invoiceNumber: invoiceNumber || purchase.purchaseNumber
          }
        },
        { session }
      );
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(
        409,
        "A purchase with this invoice number already exists"
      );
    }
    if (error.message?.includes("Transaction numbers")) {
      throw new ApiError(
        503,
        "Purchase invoice updates require a replica-set MongoDB deployment"
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return purchase;
}

export async function listPurchases(businessId, query = {}) {
  const filter = { businessId };
  if (query.supplierId) filter.supplierId = query.supplierId;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.from || query.to) {
    filter.purchaseDate = {};
    if (query.from) filter.purchaseDate.$gte = new Date(query.from);
    if (query.to) filter.purchaseDate.$lte = new Date(query.to);
  }

  return Purchase.find(filter)
    .populate("supplierId", "name phone partyType")
    .sort({ purchaseDate: -1, createdAt: -1 })
    .lean();
}
