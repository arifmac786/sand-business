import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createSale,
  listSales
} from "../services/saleService.js";

export async function create(req, res) {
  const sale = await createSale(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { sale },
    "Sale created"
  );
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const sales = await listSales(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { sales },
    "Sales retrieved"
  );
  res.status(response.statusCode).json(response.body);
}
