import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createParty,
  getOutstanding,
  getParty,
  getPartyLedger,
  listParties,
  updateParty
} from "../services/partyService.js";

export async function create(req, res) {
  const party = await createParty(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { party },
    "Party created"
  );
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const parties = await listParties(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { parties },
    "Parties retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function get(req, res) {
  const party = await getParty(req.businessId, req.params.partyId);
  const response = new ApiResponse(
    200,
    { party },
    "Party retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function update(req, res) {
  const party = await updateParty(
    req.businessId,
    req.params.partyId,
    req.body
  );
  const response = new ApiResponse(
    200,
    { party },
    "Party updated"
  );
  res.status(response.statusCode).json(response.body);
}

export async function ledger(req, res) {
  const report = await getPartyLedger(
    req.businessId,
    req.params.partyId,
    req.query
  );
  const response = new ApiResponse(
    200,
    { report },
    "Party ledger retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function outstanding(req, res) {
  const parties = await getOutstanding(req.businessId);
  const response = new ApiResponse(
    200,
    { parties },
    "Party outstanding balances retrieved"
  );
  res.status(response.statusCode).json(response.body);
}
