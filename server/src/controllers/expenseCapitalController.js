import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createCapitalTransaction,
  createExpense,
  listExpenses
} from "../services/expenseCapitalService.js";

export async function createExpenseRecord(req, res) {
  const expense = await createExpense(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { expense },
    "Expense posted"
  );
  res.status(response.statusCode).json(response.body);
}

export async function listExpenseRecords(req, res) {
  const expenses = await listExpenses(req.businessId);
  const response = new ApiResponse(
    200,
    { expenses },
    "Expenses retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function createCapital(req, res) {
  const transaction = await createCapitalTransaction(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { transaction },
    "Capital transaction posted"
  );
  res.status(response.statusCode).json(response.body);
}
