import mongoose from "mongoose";
import { DEFAULT_INVENTORY_UNITS } from "../constants/defaultInventoryUnits.js";
import { InventoryUnit } from "../models/InventoryUnit.js";
import { StockMovement } from "../models/StockMovement.js";
import { Business } from "../models/Business.js";
import { Purchase } from "../models/Purchase.js";
import { Sale } from "../models/Sale.js";
import { StockLot } from "../models/StockLot.js";
import { ApiError } from "../utils/ApiError.js";
import { buildStockLotsFromHistory } from "./stockLotLedger.js";
import { summarizeStockMovementTotals } from "./stockMetrics.js";

export async function ensureStockLotsInitialized(businessId) {
  const initialized = await Business.exists({
    _id: businessId,
    stockLotsInitialized: true
  });
  if (initialized) return;

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const business = await Business.findById(businessId).session(session);
      if (!business || business.stockLotsInitialized) return;

      const purchases = await Purchase.find({ businessId })
        .sort({ purchaseDate: 1, createdAt: 1 })
        .session(session)
        .lean();
      const sales = await Sale.find({ businessId })
        .sort({ saleDate: 1, createdAt: 1 })
        .session(session)
        .lean();
      const movements = await StockMovement.find({ businessId })
        .sort({ date: 1, createdAt: 1 })
        .session(session)
        .lean();
      const lots = buildStockLotsFromHistory({
        businessId,
        purchases,
        sales,
        movements
      });

      if (lots.length) {
        await StockLot.insertMany(lots, { session });
      }

      business.stockLotsInitialized = true;
      await business.save({ session });
    });
  } catch (error) {
    if (error.message?.includes("Transaction numbers")) {
      throw new ApiError(
        503,
        "Stock-lot initialization requires a replica-set MongoDB deployment"
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function listAvailableStockLots(
  businessId,
  { includeSoldOut = false } = {}
) {
  await ensureStockLotsInitialized(businessId);
  const filter = { businessId };
  if (!includeSoldOut) filter.availableBaseQuantity = { $gt: 0 };
  return StockLot.find(filter)
    .populate("supplierId", "name")
    .sort({ date: 1, createdAt: 1 })
    .lean();
}

export async function seedInventoryUnits(businessId) {
  await Promise.all(
    DEFAULT_INVENTORY_UNITS.map((unit) =>
      InventoryUnit.updateOne(
        { businessId, code: unit.code },
        { $setOnInsert: { businessId, ...unit } },
        { upsert: true }
      )
    )
  );
  return InventoryUnit.find({ businessId }).sort({ code: 1 }).lean();
}

export async function listInventoryUnits(businessId) {
  return InventoryUnit.find({ businessId }).sort({ code: 1 }).lean();
}

export async function adjustStock(businessId, userId, data) {
  await ensureStockLotsInitialized(businessId);

  const sourceId = data.sourceId || new mongoose.Types.ObjectId();
  const existing = await StockMovement.findOne({
    businessId,
    sourceType: "stock-adjustment",
    sourceId
  });

  if (existing) return existing;

  const unit = await InventoryUnit.findOne({
    businessId,
    code: data.unitCode.toUpperCase(),
    isActive: true
  });

  if (!unit) {
    throw new ApiError(400, "Inventory unit is invalid or inactive");
  }

  if (!unit.isBaseUnit &&
      (!unit.toBaseNumerator || !unit.toBaseDenominator)) {
    throw new ApiError(
      400,
      "Configure the unit conversion to the base unit before moving stock"
    );
  }

  const signedBaseQuantity =
    data.quantity > 0 ? data.baseQuantity : -data.baseQuantity;

  const session = await mongoose.startSession();
  let movement;

  try {
    await session.withTransaction(async () => {
      const duplicate = await StockMovement.findOne({
        businessId,
        sourceType: "stock-adjustment",
        sourceId
      }).session(session);
      if (duplicate) {
        movement = duplicate;
        return;
      }

      if (signedBaseQuantity < 0) {
        let remaining = Math.abs(signedBaseQuantity);
        const lots = await StockLot.find({
          businessId,
          availableBaseQuantity: { $gt: 0 },
          date: { $lte: data.date }
        })
          .sort({ date: 1, createdAt: 1 })
          .session(session);

        for (const lot of lots) {
          if (remaining === 0) break;
          const deduction = Math.min(lot.availableBaseQuantity, remaining);
          const result = await StockLot.updateOne(
            {
              _id: lot._id,
              businessId,
              availableBaseQuantity: { $gte: deduction }
            },
            { $inc: { availableBaseQuantity: -deduction } },
            { session }
          );
          if (result.modifiedCount !== 1) {
            throw new ApiError(
              409,
              "Stock changed while applying the adjustment; refresh and try again"
            );
          }
          remaining -= deduction;
        }
      }

      [movement] = await StockMovement.create(
        [{
          businessId,
          movementType: "ADJUSTMENT",
          sourceType: "stock-adjustment",
          sourceId,
          date: data.date,
          unitCode: unit.code,
          quantity: data.quantity,
          baseQuantity: signedBaseQuantity,
          costPaisePerBaseUnit: data.costPaisePerBaseUnit || 0,
          amountPaise:
            (data.costPaisePerBaseUnit || 0) * data.baseQuantity,
          description: data.description || "Stock adjustment",
          createdBy: userId
        }],
        { session }
      );

      if (signedBaseQuantity > 0) {
        await StockLot.create(
          [{
            businessId,
            sourceType: "stock-adjustment",
            sourceId,
            sourceItemIndex: 0,
            invoiceNumber: `STOCK-${String(sourceId).slice(-8)}`,
            description: data.description || "Stock adjustment",
            unitCode: unit.code,
            receivedBaseQuantity: signedBaseQuantity,
            availableBaseQuantity: signedBaseQuantity,
            date: data.date
          }],
          { session }
        );
      }
    });
  } catch (error) {
    if (error.message?.includes("Transaction numbers")) {
      throw new ApiError(
        503,
        "Stock adjustment posting requires a replica-set MongoDB deployment"
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return movement;
}

export async function recordStockIn({
  businessId,
  userId,
  sourceType,
  sourceId,
  date,
  unitCode,
  quantity,
  baseQuantity,
  costPaisePerBaseUnit,
  movementType = "PURCHASE",
  description
}) {
  const existing = await StockMovement.findOne({
    businessId,
    sourceType,
    sourceId
  });
  if (existing) return existing;

  return StockMovement.create({
    businessId,
    movementType,
    sourceType,
    sourceId,
    date,
    unitCode,
    quantity,
    baseQuantity,
    costPaisePerBaseUnit,
    amountPaise: costPaisePerBaseUnit * baseQuantity,
    description,
    createdBy: userId
  });
}

export async function recordStockOut({
  businessId,
  userId,
  sourceType,
  sourceId,
  date,
  unitCode,
  quantity,
  baseQuantity,
  movementType = "SALE",
  description
}) {
  const existing = await StockMovement.findOne({
    businessId,
    sourceType,
    sourceId
  });
  if (existing) return existing;

  const cost = await getWeightedAverageCostPaise(businessId, date);

  return StockMovement.create({
    businessId,
    movementType,
    sourceType,
    sourceId,
    date,
    unitCode,
    quantity,
    baseQuantity: -baseQuantity,
    costPaisePerBaseUnit: cost,
    amountPaise: cost * baseQuantity,
    description,
    createdBy: userId
  });
}

export async function getWeightedAverageCostPaise(businessId, throughDate) {
  const filter = { businessId };
  if (throughDate) filter.date = { $lte: new Date(throughDate) };

  const movements = await StockMovement.find(filter)
    .sort({ date: 1, createdAt: 1 })
    .lean();

  let quantity = 0;
  let inventoryValue = 0;

  for (const movement of movements) {
    if (movement.baseQuantity > 0) {
      quantity += movement.baseQuantity;
      inventoryValue += movement.amountPaise;
    } else {
      const quantityOut = Math.abs(movement.baseQuantity);
      const average =
        quantity > 0 ? Math.floor(inventoryValue / quantity) : 0;
      inventoryValue -= average * quantityOut;
      quantity -= quantityOut;
    }

    if (quantity > 0 && inventoryValue < 0) {
      inventoryValue = 0;
    }
  }

  return quantity > 0 ? Math.floor(inventoryValue / quantity) : 0;
}

export async function getStockReport(businessId) {
  const movements = await StockMovement.find({ businessId })
    .sort({ date: 1, createdAt: 1 })
    .lean();

  let quantity = 0;
  let inventoryValue = 0;
  let averageCost = 0;

  for (const movement of movements) {
    if (movement.baseQuantity > 0) {
      quantity += movement.baseQuantity;
      inventoryValue += movement.amountPaise;
      averageCost =
        quantity > 0 ? Math.floor(inventoryValue / quantity) : 0;
    } else {
      const quantityOut = Math.abs(movement.baseQuantity);
      const costPerUnit =
        quantity > 0 ? Math.floor(inventoryValue / quantity) : 0;
      inventoryValue -= costPerUnit * quantityOut;
      quantity -= quantityOut;
      averageCost =
        quantity > 0 ? Math.floor(inventoryValue / quantity) : 0;
      if (quantity < 0) quantity = 0;
    }
  }

  const stockTotals = summarizeStockMovementTotals(movements);
  return {
    baseQuantity: quantity,
    remainingStockQuantity: quantity,
    ...stockTotals,
    baseUnitCode: "CUBIC_METER",
    averageCostPaisePerBaseUnit: averageCost,
    inventoryValuePaise: quantity > 0 ? inventoryValue : 0,
    movements
  };
}
