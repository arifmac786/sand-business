import { ApiResponse } from "../utils/ApiResponse.js";
import { createJournal } from "../services/journalService.js";
import {
  getGeneralLedger,
  getTrialBalance,
  getProfitAndLoss,
  getBalanceSheet,
  getDayBook,
  getDashboard
} from "../services/reportService.js";
import { ApiError } from "../utils/ApiError.js";

export async function trialBalance(req, res) {
  const report = await getTrialBalance(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { report },
    "Trial balance retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function generalLedger(req, res) {
  const ledger = await getGeneralLedger(
    req.businessId,
    req.params.accountId,
    req.query
  );

  if (!ledger) {
    throw new ApiError(404, "Account not found");
  }

  const response = new ApiResponse(
    200,
    { ledger },
    "General ledger retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function openingBalances(req, res) {
  const entry = await createJournal(req.businessId, req.user._id, {
    ...req.body,
    sourceType: "opening-balance",
    sourceId: req.businessId,
    postingType: "automatic",
    status: "posted",
    description: req.body.description || "Opening balances"
  });

  const response = new ApiResponse(
    201,
    { entry },
    "Opening balances posted"
  );
  res.status(response.statusCode).json(response.body);
}

export async function profitAndLoss(req, res) {
  const report = await getProfitAndLoss(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { report },
    "Profit and loss retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function balanceSheet(req, res) {
  const report = await getBalanceSheet(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { report },
    "Balance sheet retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function dayBook(req, res) {
  const entries = await getDayBook(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { entries },
    "Day book retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function dashboard(req, res) {
  const report = await getDashboard(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { report },
    "Dashboard retrieved"
  );
  res.status(response.statusCode).json(response.body);
}
