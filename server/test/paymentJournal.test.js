import { describe, expect, it } from "vitest";
import { buildPaymentJournalLines } from "../src/services/paymentJournal.js";

const accounts = {
  cash: "cash",
  payable: "payable",
  supplierAdvance: "supplier-advance",
  receivable: "receivable",
  customerAdvance: "customer-advance",
  party: "party"
};

function expectBalanced(lines, amount) {
  expect(lines.every((line) => line.accountId)).toBe(true);
  expect(lines.reduce((sum, line) => sum + line.debit, 0)).toBe(amount);
  expect(lines.reduce((sum, line) => sum + line.credit, 0)).toBe(amount);
}

describe("payment journal lines", () => {
  it("debits both payables and supplier advances when a payment is partly unallocated", () => {
    const lines = buildPaymentJournalLines({
      partyType: "Supplier",
      amount: 10000,
      allocated: 7000,
      advanceAmount: 3000,
      partyId: accounts.party,
      cashAccountId: accounts.cash,
      payableAccountId: accounts.payable,
      supplierAdvanceAccountId: accounts.supplierAdvance
    });

    expect(lines).toEqual([
      {
        accountId: accounts.payable,
        debit: 7000,
        credit: 0,
        partyId: accounts.party
      },
      {
        accountId: accounts.supplierAdvance,
        debit: 3000,
        credit: 0,
        partyId: accounts.party
      },
      {
        accountId: accounts.cash,
        debit: 0,
        credit: 10000,
        partyId: accounts.party
      }
    ]);
    expectBalanced(lines, 10000);
  });

  it("credits receivables and customer advances for a partly allocated receipt", () => {
    const lines = buildPaymentJournalLines({
      partyType: "Customer",
      amount: 10000,
      allocated: 7000,
      advanceAmount: 3000,
      partyId: accounts.party,
      cashAccountId: accounts.cash,
      receivableAccountId: accounts.receivable,
      customerAdvanceAccountId: accounts.customerAdvance
    });

    expectBalanced(lines, 10000);
    expect(lines.map((line) => line.accountId)).toEqual([
      accounts.cash,
      accounts.receivable,
      accounts.customerAdvance
    ]);
  });
});
