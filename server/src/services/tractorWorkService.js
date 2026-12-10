import { TractorWork } from "../models/TractorWork.js";
import { ApiError } from "../utils/ApiError.js";

function calculateAmounts(record) {
  const incomeAmount = record.trips * record.ratePerTrip;
  const totalCosts = record.dieselCost + record.driverCost;
  const netProfit = incomeAmount - totalCosts;
  if (
    !Number.isSafeInteger(incomeAmount) ||
    !Number.isSafeInteger(totalCosts) ||
    !Number.isSafeInteger(netProfit)
  ) {
    throw new ApiError(400, "Tractor work income is outside the supported range");
  }
  return { incomeAmount, netProfit };
}

function withProfit(work) {
  const record = typeof work.toObject === "function" ? work.toObject() : work;
  return { ...record, ...calculateAmounts(record) };
}

export async function createTractorWork(businessId, userId, data) {
  calculateAmounts(data);

  const work = await TractorWork.create({
    businessId,
    workDate: data.workDate,
    tractorName: data.tractorName,
    description: data.description || "",
    trips: data.trips,
    ratePerTrip: data.ratePerTrip,
    dieselCost: data.dieselCost,
    driverCost: data.driverCost,
    createdBy: userId
  });

  return withProfit(work);
}

export async function listTractorWork(businessId) {
  const workRecords = await TractorWork.find({ businessId })
    .sort({ workDate: -1, createdAt: -1 })
    .lean();

  return workRecords.map(withProfit);
}
