import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createPurchase,
  listPurchases,
  updatePurchaseInvoiceNumber
} from "../services/purchaseService.js";

export async function create(req, res) {
  const purchase = await createPurchase(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { purchase },
    "Purchase created"
  );
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const purchases = await listPurchases(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { purchases },
    "Purchases retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function updateInvoiceNumber(req, res) {
  const purchase = await updatePurchaseInvoiceNumber(
    req.businessId,
    req.params.purchaseId,
    req.body.invoiceNumber
  );
  const response = new ApiResponse(
    200,
    { purchase },
    "Purchase invoice number updated"
  );
  res.status(response.statusCode).json(response.body);
}
