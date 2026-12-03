import { ApiError } from "../utils/ApiError.js";

export function buildPaymentJournalLines({
  partyType,
  amount,
  allocated,
  advanceAmount,
  partyId,
  cashAccountId,
  payableAccountId,
  supplierAdvanceAccountId,
  receivableAccountId,
  customerAdvanceAccountId
}) {
  const lines = [];

  if (partyType === "Supplier") {
    if (allocated > 0) {
      if (!payableAccountId) {
        throw new ApiError(400, "Accounts payable account is not configured");
      }
      lines.push({
        accountId: payableAccountId,
        debit: allocated,
        credit: 0,
        partyId
      });
    }

    if (advanceAmount > 0) {
      if (!supplierAdvanceAccountId) {
        throw new ApiError(400, "Supplier advance account is not configured");
      }
      lines.push({
        accountId: supplierAdvanceAccountId,
        debit: advanceAmount,
        credit: 0,
        partyId
      });
    }

    lines.push({
      accountId: cashAccountId,
      debit: 0,
      credit: amount,
      partyId
    });
    return lines;
  }

  lines.push({
    accountId: cashAccountId,
    debit: amount,
    credit: 0,
    partyId
  });

  if (allocated > 0) {
    if (!receivableAccountId) {
      throw new ApiError(400, "Accounts receivable account is not configured");
    }
    lines.push({
      accountId: receivableAccountId,
      debit: 0,
      credit: allocated,
      partyId
    });
  }

  if (advanceAmount > 0) {
    if (!customerAdvanceAccountId) {
      throw new ApiError(400, "Customer advance account is not configured");
    }
    lines.push({
      accountId: customerAdvanceAccountId,
      debit: 0,
      credit: advanceAmount,
      partyId
    });
  }

  return lines;
}
