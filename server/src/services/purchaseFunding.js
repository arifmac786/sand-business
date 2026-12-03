import { ApiError } from "../utils/ApiError.js";

export function assertWithinOwnerCapital(paidAmount, { debit = 0, credit = 0 }) {
  const ownerCapitalBalance = Math.max(credit - debit, 0);

  if (paidAmount > ownerCapitalBalance) {
    throw new ApiError(
      400,
      `Paid amount exceeds the Owner Capital balance of ${ownerCapitalBalance} paise`
    );
  }

  return ownerCapitalBalance;
}
