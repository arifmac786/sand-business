import { Party } from "../models/Party.js";
import { Account } from "../models/Account.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { ApiError } from "../utils/ApiError.js";
import { createJournal } from "./journalService.js";

export async function listParties(businessId, query = {}) {
  const filter = { businessId };

  if (query.partyType) filter.partyType = query.partyType;
  if (query.search) {
    filter.name = { $regex: query.search, $options: "i" };
  }

  return Party.find(filter).sort({ name: 1 }).lean();
}

export async function createParty(businessId, userId, data) {
  const party = await Party.create({
    businessId,
    ...data,
    openingBalance: data.openingBalance || 0,
    balanceType: data.balanceType || "Debit"
  });

  if (party.openingBalance > 0) {
    let debitAccountCode;
    let creditAccountCode;

    if (party.partyType === "Supplier") {
      if (party.balanceType === "Credit") {
        debitAccountCode = "3003";
        creditAccountCode = "2001";
      } else {
        debitAccountCode = "1301";
        creditAccountCode = "3003";
      }
    } else {
      if (party.balanceType === "Debit") {
        debitAccountCode = "1101";
        creditAccountCode = "3003";
      } else {
        debitAccountCode = "3003";
        creditAccountCode = "2002";
      }
    }

    const debitAccount = await Account.findOne({
      businessId,
      code: debitAccountCode
    });
    const creditAccount = await Account.findOne({
      businessId,
      code: creditAccountCode
    });

    if (!debitAccount || !creditAccount) {
      throw new ApiError(
        400,
        "Seed the chart of accounts before creating party opening balances"
      );
    }

    await createJournal(businessId, userId, {
      date: new Date(),
      description: `Opening balance for ${party.name}`,
      sourceType: "party-opening-balance",
      sourceId: party._id,
      postingType: "automatic",
      status: "posted",
      lines: [
        {
          accountId: debitAccount._id,
          debit: party.openingBalance,
          credit: 0,
          partyId: party._id
        },
        {
          accountId: creditAccount._id,
          debit: 0,
          credit: party.openingBalance,
          partyId: party._id
        }
      ]
    });
  }

  return party;
}

export async function getParty(businessId, partyId) {
  const party = await Party.findOne({
    _id: partyId,
    businessId
  }).lean();

  if (!party) {
    throw new ApiError(404, "Party not found");
  }
  return party;
}

export async function updateParty(businessId, partyId, data) {
  const party = await Party.findOne({
    _id: partyId,
    businessId
  });

  if (!party) {
    throw new ApiError(404, "Party not found");
  }

  Object.assign(party, data);
  await party.save();
  return party;
}

export async function getPartyLedger(businessId, partyId, query = {}) {
  await getParty(businessId, partyId);

  const filter = {
    businessId,
    status: "posted",
    "lines.partyId": partyId
  };

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }

  const entries = await JournalEntry.find(filter)
    .populate("lines.accountId", "code name type")
    .sort({ date: 1, createdAt: 1 })
    .lean();

  let balance = 0;
  const transactions = [];

  for (const entry of entries) {
    for (const line of entry.lines) {
      if (String(line.partyId) !== String(partyId)) continue;
      balance += line.debit - line.credit;
      transactions.push({
        journalId: entry._id,
        entryNumber: entry.entryNumber,
        date: entry.date,
        description: line.description || entry.description,
        debit: line.debit,
        credit: line.credit,
        runningBalance: balance
      });
    }
  }

  return {
    openingBalance: 0,
    transactions,
    closingBalance: balance
  };
}

export async function getOutstanding(businessId) {
  const parties = await Party.find({
    businessId,
    isActive: true
  }).lean();

  const receivableRows = await JournalEntry.aggregate([
    {
      $match: {
        businessId,
        status: "posted",
        "lines.partyId": { $exists: true }
      }
    },
    { $unwind: "$lines" },
    { $match: { "lines.partyId": { $exists: true } } },
    {
      $group: {
        _id: "$lines.partyId",
        debit: { $sum: "$lines.debit" },
        credit: { $sum: "$lines.credit" }
      }
    }
  ]);

  const balanceByParty = new Map(
    receivableRows.map((row) => [String(row._id), row.debit - row.credit])
  );

  return parties.map((party) => ({
    partyId: party._id,
    name: party.name,
    partyType: party.partyType,
    balance: balanceByParty.get(String(party._id)) || 0
  })).filter((row) => row.balance !== 0);
}
