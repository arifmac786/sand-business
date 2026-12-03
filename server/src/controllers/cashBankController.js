import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import {
  createTransfer,
  getCashBankBook
} from "../services/cashBankService.js";

export async function transfer(req, res) {
  const transaction = await createTransfer(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { transaction },
    "Cash/bank transfer posted"
  );
  res.status(response.statusCode).json(response.body);
}

export async function cashBook(req, res) {
  const book = await getCashBankBook(
    req.businessId,
    "1001",
    req.query
  );
  if (!book) throw new ApiError(404, "Cash account not found");
  const response = new ApiResponse(200, { book }, "Cash book retrieved");
  res.status(response.statusCode).json(response.body);
}

export async function bankBook(req, res) {
  const book = await getCashBankBook(
    req.businessId,
    "1002",
    req.query
  );
  if (!book) throw new ApiError(404, "Bank account not found");
  const response = new ApiResponse(200, { book }, "Bank book retrieved");
  res.status(response.statusCode).json(response.body);
}
