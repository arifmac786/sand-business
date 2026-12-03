import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createPayment,
  listPayments
} from "../services/paymentService.js";

export async function create(req, res) {
  const payment = await createPayment(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { payment },
    "Payment posted"
  );
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const payments = await listPayments(req.businessId);
  const response = new ApiResponse(
    200,
    { payments },
    "Payments retrieved"
  );
  res.status(response.statusCode).json(response.body);
}
