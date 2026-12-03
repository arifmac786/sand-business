import { DEFAULT_ACCOUNTS } from "../constants/defaultAccounts.js";
import { ApiError } from "../utils/ApiError.js";
import { Account } from "../models/Account.js";

export async function seedDefaultAccounts(businessId) {
  await Promise.all(
    DEFAULT_ACCOUNTS.map((account) =>
      Account.updateOne(
        { businessId, code: account.code },
        {
          $setOnInsert: {
            businessId,
            ...account
          }
        },
        { upsert: true }
      )
    )
  );

  return Account.find({ businessId }).sort({ code: 1 });
}

export async function listAccounts(businessId) {
  return Account.find({ businessId }).sort({ code: 1 }).lean();
}

export async function createAccount(businessId, data) {
  const existing = await Account.exists({
    businessId,
    code: data.code.toUpperCase()
  });

  if (existing) {
    throw new ApiError(409, "An account with this code already exists");
  }

  return Account.create({
    businessId,
    ...data,
    code: data.code.toUpperCase()
  });
}

export async function updateAccount(businessId, accountId, data) {
  const account = await Account.findOne({
    _id: accountId,
    businessId
  });

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  if (account.isSystem && data.isActive === false) {
    throw new ApiError(400, "System accounts cannot be deactivated");
  }

  Object.assign(account, data);
  await account.save();
  return account;
}
