import { Account } from "../models/Account.js";
import { JournalEntry } from "../models/JournalEntry.js";
import { Purchase } from "../models/Purchase.js";
import { Sale } from "../models/Sale.js";
import { Expense } from "../models/Expense.js";
import { Party } from "../models/Party.js";
import { StockMovement } from "../models/StockMovement.js";
import { summarizeStockMovementTotals } from "./stockMetrics.js";

export function paiseToRupees(paise) {
  return paise / 100;
}

export async function getTrialBalance(businessId, query = {}) {
  const filter = { businessId, status: "posted" };

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }

  const accounts = await Account.find({ businessId }).sort({ code: 1 }).lean();
  const totals = await JournalEntry.aggregate([
    { $match: filter },
    { $unwind: "$lines" },
    {
      $group: {
        _id: "$lines.accountId",
        debit: { $sum: "$lines.debit" },
        credit: { $sum: "$lines.credit" }
      }
    }
  ]);

  const totalsByAccount = new Map(
    totals.map((row) => [String(row._id), row])
  );

  let totalDebit = 0;
  let totalCredit = 0;
  const rows = accounts.map((account) => {
    const row = totalsByAccount.get(String(account._id)) || {
      debit: 0,
      credit: 0
    };
    totalDebit += row.debit;
    totalCredit += row.credit;

    const net = row.debit - row.credit;
    return {
      accountId: account._id,
      code: account.code,
      name: account.name,
      type: account.type,
      debit: net > 0 ? net : 0,
      credit: net < 0 ? -net : 0,
      totalDebit: row.debit,
      totalCredit: row.credit
    };
  });

  return {
    rows,
    totalDebit,
    totalCredit,
    balanced: totalDebit === totalCredit
  };
}

export async function getGeneralLedger(businessId, accountId, query = {}) {
  const account = await Account.findOne({
    _id: accountId,
    businessId
  }).lean();

  if (!account) {
    return null;
  }

  const filter = {
    businessId,
    status: "posted",
    "lines.accountId": account._id
  };

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }

  const entries = await JournalEntry.find(filter)
    .sort({ date: 1, createdAt: 1 })
    .lean();

  let openingBalance = 0;

  if (query.from) {
    const openingEntries = await JournalEntry.aggregate([
      {
        $match: {
          businessId,
          status: "posted",
          date: { $lt: new Date(query.from) },
          "lines.accountId": account._id
        }
      },
      { $unwind: "$lines" },
      { $match: { "lines.accountId": account._id } },
      {
        $group: {
          _id: null,
          debit: { $sum: "$lines.debit" },
          credit: { $sum: "$lines.credit" }
        }
      }
    ]);

    if (openingEntries.length) {
      openingBalance =
        openingEntries[0].debit - openingEntries[0].credit;
    }
  }

  let runningBalance = openingBalance;
  const transactions = entries.map((entry) => {
    const line = entry.lines.find(
      (item) => String(item.accountId) === String(account._id)
    );
    runningBalance += line.debit - line.credit;

    return {
      journalId: entry._id,
      entryNumber: entry.entryNumber,
      date: entry.date,
      description: entry.description,
      debit: line.debit,
      credit: line.credit,
      runningBalance
    };
  });

  return {
    account,
    openingBalance,
    transactions,
    closingBalance: runningBalance
  };
}

function dateFilter(field, query) {
  const filter = {};
  if (query.from || query.to) {
    filter[field] = {};
    if (query.from) filter[field].$gte = new Date(query.from);
    if (query.to) filter[field].$lte = new Date(query.to);
  }
  return filter;
}

export async function getProfitAndLoss(businessId, query = {}) {
  const match = { businessId, status: "posted" };
  if (query.from || query.to) {
    match.date = {};
    if (query.from) match.date.$gte = new Date(query.from);
    if (query.to) match.date.$lte = new Date(query.to);
  }

  const accounts = await Account.find({ businessId }).lean();
  const totals = await JournalEntry.aggregate([
    { $match: match },
    { $unwind: "$lines" },
    {
      $group: {
        _id: "$lines.accountId",
        debit: { $sum: "$lines.debit" },
        credit: { $sum: "$lines.credit" }
      }
    }
  ]);
  const totalsByAccount = new Map(
    totals.map((row) => [String(row._id), row])
  );

  const income = [];
  const expenses = [];
  let totalIncome = 0;
  let totalExpenses = 0;

  for (const account of accounts) {
    const row = totalsByAccount.get(String(account._id));
    if (!row) continue;

    if (account.type === "Income") {
      const amount = row.credit - row.debit;
      if (amount !== 0) {
        income.push({
          accountId: account._id,
          code: account.code,
          name: account.name,
          amount
        });
        totalIncome += amount;
      }
    }

    if (account.type === "Expense") {
      const amount = row.debit - row.credit;
      if (amount !== 0) {
        expenses.push({
          accountId: account._id,
          code: account.code,
          name: account.name,
          amount
        });
        totalExpenses += amount;
      }
    }
  }

  const costOfGoodsSold =
    expenses.find((row) => row.code === "5001")?.amount || 0;
  const grossProfit = totalIncome - costOfGoodsSold;
  const netProfit = totalIncome - totalExpenses;

  return {
    income,
    expenses,
    totalIncome,
    totalExpenses,
    costOfGoodsSold,
    grossProfit,
    netProfit
  };
}

export async function getBalanceSheet(businessId, query = {}) {
  const match = { businessId, status: "posted" };
  if (query.to) match.date = { $lte: new Date(query.to) };

  const accounts = await Account.find({ businessId }).lean();
  const totals = await JournalEntry.aggregate([
    { $match: match },
    { $unwind: "$lines" },
    {
      $group: {
        _id: "$lines.accountId",
        debit: { $sum: "$lines.debit" },
        credit: { $sum: "$lines.credit" }
      }
    }
  ]);
  const totalsByAccount = new Map(
    totals.map((row) => [String(row._id), row])
  );

  const assets = [];
  const liabilities = [];
  const equity = [];
  let totalAssets = 0;
  let totalLiabilities = 0;
  let totalEquity = 0;

  for (const account of accounts) {
    const row = totalsByAccount.get(String(account._id)) || {
      debit: 0,
      credit: 0
    };

    if (account.type === "Asset") {
      const amount = row.debit - row.credit;
      if (amount !== 0) {
        assets.push({ accountId: account._id, code: account.code, name: account.name, amount });
        totalAssets += amount;
      }
    }
    if (account.type === "Liability") {
      const amount = row.credit - row.debit;
      if (amount !== 0) {
        liabilities.push({ accountId: account._id, code: account.code, name: account.name, amount });
        totalLiabilities += amount;
      }
    }
    if (account.type === "Equity") {
      const amount = row.credit - row.debit;
      if (amount !== 0) {
        equity.push({ accountId: account._id, code: account.code, name: account.name, amount });
        totalEquity += amount;
      }
    }
  }

  const profitAndLoss = await getProfitAndLoss(businessId, {
    to: query.to
  });
  if (profitAndLoss.netProfit !== 0) {
    equity.push({
      accountId: null,
      code: "NET-INCOME",
      name: "Current Period Earnings",
      amount: profitAndLoss.netProfit
    });
    totalEquity += profitAndLoss.netProfit;
  }

  return {
    assets,
    liabilities,
    equity,
    totalAssets,
    totalLiabilities,
    totalEquity,
    balanced: totalAssets === totalLiabilities + totalEquity
  };
}

export async function getDayBook(businessId, query = {}) {
  const filter = { businessId };
  if (query.status) filter.status = query.status;
  if (query.from || query.to) {
    filter.date = {};
    if (query.from) filter.date.$gte = new Date(query.from);
    if (query.to) filter.date.$lte = new Date(query.to);
  }

  return JournalEntry.find(filter)
    .populate("lines.accountId", "code name type")
    .sort({ date: -1, createdAt: -1 })
    .lean();
}

export async function getDashboard(businessId, query = {}) {
  const purchaseFilter = dateFilter("purchaseDate", query);
  const saleFilter = dateFilter("saleDate", query);
  const expenseFilter = dateFilter("expenseDate", query);

  purchaseFilter.businessId = businessId;
  saleFilter.businessId = businessId;
  expenseFilter.businessId = businessId;

  const [purchases, sales, expenses, stockMovements, parties, cashBankAccounts] =
    await Promise.all([
      Purchase.find(purchaseFilter).lean(),
      Sale.find(saleFilter).lean(),
      Expense.find(expenseFilter).lean(),
      StockMovement.find({ businessId }).lean(),
      Party.find({ businessId, isActive: true }).lean(),
      Account.find({
        businessId,
        code: { $in: ["1001", "1002"] }
      }).select("_id code").lean()
    ]);
  const profitAndLoss = await getProfitAndLoss(businessId, query);
  const accountIds = cashBankAccounts.map((account) => account._id);
  const cashBankTotals = accountIds.length
    ? await JournalEntry.aggregate([
        { $match: { businessId, status: "posted" } },
        { $unwind: "$lines" },
        { $match: { "lines.accountId": { $in: accountIds } } },
        {
          $group: {
            _id: "$lines.accountId",
            debit: { $sum: "$lines.debit" },
            credit: { $sum: "$lines.credit" }
          }
        }
      ])
    : [];
  const totalsByAccountId = new Map(
    cashBankTotals.map((row) => [String(row._id), row])
  );
  const cashBankBalances = cashBankAccounts.map((account) => {
    const totals = totalsByAccountId.get(String(account._id));
    return {
      code: account.code,
      balance: (totals?.debit || 0) - (totals?.credit || 0)
    };
  });
  const cashBalance = cashBankBalances.find((row) => row.code === "1001")?.balance || 0;
  const bankBalance = cashBankBalances.find((row) => row.code === "1002")?.balance || 0;
  const totalSales = sales.reduce((sum, row) => sum + row.totalAmount, 0);
  const totalExpenses = expenses.reduce((sum, row) => sum + row.amount, 0);
  const stockTotals = summarizeStockMovementTotals(stockMovements);

  let stockQuantity = 0;
  let inventoryValue = 0;
  let averageCost = 0;
  for (const movement of stockMovements.sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  )) {
    if (movement.baseQuantity > 0) {
      stockQuantity += movement.baseQuantity;
      inventoryValue += movement.amountPaise;
      averageCost =
        stockQuantity > 0
          ? Math.floor(inventoryValue / stockQuantity)
          : 0;
    } else {
      const outQuantity = Math.abs(movement.baseQuantity);
      const costPerUnit =
        stockQuantity > 0
          ? Math.floor(inventoryValue / stockQuantity)
          : 0;
      inventoryValue -= costPerUnit * outQuantity;
      stockQuantity -= outQuantity;
      averageCost =
        stockQuantity > 0
          ? Math.floor(inventoryValue / stockQuantity)
          : 0;
      if (stockQuantity < 0) stockQuantity = 0;
    }
  }

  return {
    totalPurchases: purchases.reduce(
      (sum, row) => sum + row.totalAmount,
      0
    ),
    totalSales,
    totalExpenses,
    cashBalance,
    bankBalance,
    remainingBalance: cashBalance + bankBalance,
    accountsReceivable: sales.reduce(
      (sum, row) => sum + row.dueAmount,
      0
    ),
    accountsPayable: purchases.reduce(
      (sum, row) => sum + row.dueAmount,
      0
    ),
    inventoryQuantity: stockQuantity,
    remainingStockQuantity: stockQuantity,
    ...stockTotals,
    inventoryValuePaise:
      stockQuantity > 0 ? inventoryValue : 0,
    activePartyCount: parties.length,
    grossProfit: profitAndLoss.grossProfit,
    netProfit: profitAndLoss.netProfit
  };
}
