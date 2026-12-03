import { ApiResponse } from "../utils/ApiResponse.js";
import {
  adjustStock,
  getStockReport,
  listAvailableStockLots,
  listInventoryUnits,
  seedInventoryUnits
} from "../services/inventoryService.js";

export async function seedUnits(req, res) {
  const units = await seedInventoryUnits(req.businessId);
  const response = new ApiResponse(
    200,
    { units },
    "Inventory units seeded"
  );
  res.status(response.statusCode).json(response.body);
}

export async function listUnits(req, res) {
  const units = await listInventoryUnits(req.businessId);
  const response = new ApiResponse(
    200,
    { units },
    "Inventory units retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function adjustment(req, res) {
  const movement = await adjustStock(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { movement },
    "Stock adjustment recorded"
  );
  res.status(response.statusCode).json(response.body);
}

export async function report(req, res) {
  const stock = await getStockReport(req.businessId);
  const response = new ApiResponse(
    200,
    { stock },
    "Stock report retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function lots(req, res) {
  const stockLots = await listAvailableStockLots(req.businessId, {
    includeSoldOut: req.query.includeSoldOut === "true"
  });
  const response = new ApiResponse(
    200,
    { stockLots },
    "Available stock lots retrieved"
  );
  res.status(response.statusCode).json(response.body);
}
