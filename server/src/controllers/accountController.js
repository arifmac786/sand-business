import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createAccount,
  listAccounts,
  seedDefaultAccounts,
  updateAccount
} from "../services/accountService.js";

export async function seed(req, res) {
  const accounts = await seedDefaultAccounts(req.businessId);
  const response = new ApiResponse(
    200,
    { accounts },
    "Default chart of accounts seeded"
  );
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const accounts = await listAccounts(req.businessId);
  const response = new ApiResponse(
    200,
    { accounts },
    "Accounts retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function create(req, res) {
  const account = await createAccount(req.businessId, req.body);
  const response = new ApiResponse(
    201,
    { account },
    "Account created"
  );
  res.status(response.statusCode).json(response.body);
}

export async function update(req, res) {
  const account = await updateAccount(
    req.businessId,
    req.params.accountId,
    req.body
  );
  const response = new ApiResponse(
    200,
    { account },
    "Account updated"
  );
  res.status(response.statusCode).json(response.body);
}
