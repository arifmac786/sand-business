import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  startSession: vi.fn(),
  Payment: {
    create: vi.fn(),
    exists: vi.fn(),
    findOne: vi.fn()
  },
  Party: { findOne: vi.fn() },
  Account: { findOne: vi.fn() },
  Purchase: { findOne: vi.fn() },
  Sale: { findOne: vi.fn() },
  JournalEntry: {
    create: vi.fn(),
    countDocuments: vi.fn(),
    findOne: vi.fn()
  }
}));

vi.mock("mongoose", () => ({
  default: { startSession: mocks.startSession }
}));
vi.mock("../src/models/Payment.js", () => ({ Payment: mocks.Payment }));
vi.mock("../src/models/Party.js", () => ({ Party: mocks.Party }));
vi.mock("../src/models/Account.js", () => ({ Account: mocks.Account }));
vi.mock("../src/models/Purchase.js", () => ({ Purchase: mocks.Purchase }));
vi.mock("../src/models/Sale.js", () => ({ Sale: mocks.Sale }));
vi.mock("../src/models/JournalEntry.js", () => ({
  JournalEntry: mocks.JournalEntry
}));

import { createPayment } from "../src/services/paymentService.js";

function findOneQuery(value) {
  return {
    sort() {
      return this;
    },
    select() {
      return this;
    },
    lean: async () => value
  };
}

function accountQuery(value) {
  const query = Promise.resolve(value);
  query.session = () => query;
  return query;
}

describe("createPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const session = {
      withTransaction: vi.fn(async (callback) => callback()),
      endSession: vi.fn()
    };
    mocks.startSession.mockResolvedValue(session);
    mocks.Party.findOne.mockResolvedValue({
      _id: "party-id",
      partyType: "Supplier",
      name: "Supplier"
    });
    mocks.Account.findOne.mockImplementation(() =>
      accountQuery({ _id: "account-id" })
    );
    mocks.Payment.findOne.mockReturnValue(findOneQuery(null));
    mocks.JournalEntry.findOne.mockReturnValue(findOneQuery(null));
    mocks.JournalEntry.create.mockResolvedValue([{}]);
  });

  it("retries a generated-number collision using the latest payment sequence", async () => {
    const year = new Date().getUTCFullYear();
    let paymentLookups = 0;
    mocks.Payment.findOne.mockImplementation(() => {
      paymentLookups += 1;
      const latest =
        paymentLookups === 1
          ? null
          : { paymentNumber: `PAY-${year}-000001` };
      return findOneQuery(latest);
    });
    let attempts = 0;
    mocks.Payment.create.mockImplementation(async ([payment]) => {
      attempts += 1;
      if (attempts === 1) {
        const error = new Error("duplicate payment number");
        error.code = 11000;
        error.keyPattern = { businessId: 1, paymentNumber: 1 };
        throw error;
      }
      return [{ ...payment, _id: "payment-id" }];
    });

    const result = await createPayment("business-id", "user-id", {
      partyId: "party-id",
      partyType: "Supplier",
      accountId: "account-id",
      amount: 1000,
      paymentDate: new Date(),
      allocations: []
    });

    expect(mocks.Payment.create.mock.calls.map(([payments]) => payments[0].paymentNumber))
      .toEqual([`PAY-${year}-000001`, `PAY-${year}-000002`]);
    expect(mocks.JournalEntry.create).toHaveBeenCalledTimes(1);
    expect(result.paymentNumber).toBe(`PAY-${year}-000002`);
  });

  it("retries a journal-number collision without changing the payment number", async () => {
    const year = new Date().getUTCFullYear();
    let journalLookups = 0;
    mocks.JournalEntry.findOne.mockImplementation(() => {
      journalLookups += 1;
      const latest =
        journalLookups === 1
          ? null
          : { entryNumber: `JE-${year}-000001` };
      return findOneQuery(latest);
    });
    let attempts = 0;
    mocks.Payment.create.mockImplementation(async ([payment]) => [
      { ...payment, _id: "payment-id" }
    ]);
    mocks.JournalEntry.create.mockImplementation(async ([entry]) => {
      attempts += 1;
      if (attempts === 1) {
        const error = new Error("duplicate journal number");
        error.code = 11000;
        error.keyPattern = { businessId: 1, entryNumber: 1 };
        throw error;
      }
      return [entry];
    });

    const result = await createPayment("business-id", "user-id", {
      partyId: "party-id",
      partyType: "Supplier",
      accountId: "account-id",
      amount: 1000,
      paymentDate: new Date(),
      allocations: []
    });

    expect(mocks.JournalEntry.create.mock.calls.map(([entries]) => entries[0].entryNumber))
      .toEqual([`JE-${year}-000001`, `JE-${year}-000002`]);
    expect(mocks.Payment.create).toHaveBeenCalledTimes(2);
    expect(result.paymentNumber).toBe(`PAY-${year}-000001`);
  });
});
