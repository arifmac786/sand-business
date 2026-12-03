import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createJournal,
  listJournalEntries,
  reverseJournal
} from "../services/journalService.js";

export async function create(req, res) {
  const entry = await createJournal(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(
    201,
    { entry },
    "Journal entry created"
  );
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const entries = await listJournalEntries(req.businessId, req.query);
  const response = new ApiResponse(
    200,
    { entries },
    "Journal entries retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export async function reverse(req, res) {
  const entry = await reverseJournal(
    req.businessId,
    req.user._id,
    req.params.journalId
  );
  const response = new ApiResponse(
    200,
    { entry },
    "Journal entry reversed"
  );
  res.status(response.statusCode).json(response.body);
}
