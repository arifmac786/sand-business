import { ApiResponse } from "../utils/ApiResponse.js";
import {
  createTractorWork,
  listTractorWork
} from "../services/tractorWorkService.js";

export async function create(req, res) {
  const work = await createTractorWork(
    req.businessId,
    req.user._id,
    req.body
  );
  const response = new ApiResponse(201, { work }, "Tractor work recorded");
  res.status(response.statusCode).json(response.body);
}

export async function list(req, res) {
  const workRecords = await listTractorWork(req.businessId);
  const response = new ApiResponse(
    200,
    { workRecords },
    "Tractor work retrieved"
  );
  res.status(response.statusCode).json(response.body);
}
