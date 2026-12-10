import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  startSession: vi.fn(),
  Purchase: {
    exists: vi.fn(),
    findOne: vi.fn()
  },
  StockLot: {
    updateMany: vi.fn()
  }
}));

vi.mock("mongoose", () => ({
  default: { startSession: mocks.startSession }
}));
vi.mock("../src/models/Purchase.js", () => ({ Purchase: mocks.Purchase }));
vi.mock("../src/models/Party.js", () => ({ Party: {} }));
vi.mock("../src/models/Account.js", () => ({ Account: {} }));
vi.mock("../src/models/JournalEntry.js", () => ({ JournalEntry: {} }));
vi.mock("../src/models/StockMovement.js", () => ({ StockMovement: {} }));
vi.mock("../src/models/StockLot.js", () => ({ StockLot: mocks.StockLot }));
vi.mock("../src/services/inventoryService.js", () => ({
  ensureStockLotsInitialized: vi.fn()
}));

import { updatePurchaseInvoiceNumber } from "../src/services/purchaseService.js";

describe("updatePurchaseInvoiceNumber", () => {
  let purchase;
  let session;

  beforeEach(() => {
    vi.clearAllMocks();
    session = {
      withTransaction: vi.fn(async (callback) => callback()),
      endSession: vi.fn()
    };
    mocks.startSession.mockResolvedValue(session);
    purchase = {
      _id: "purchase-id",
      purchaseNumber: "PUR-2026-000001",
      save: vi.fn()
    };
    mocks.Purchase.findOne.mockReturnValue({
      session: vi.fn().mockResolvedValue(purchase)
    });
    mocks.Purchase.exists.mockReturnValue({
      session: vi.fn().mockResolvedValue(null)
    });
    mocks.StockLot.updateMany.mockResolvedValue({ modifiedCount: 1 });
  });

  it("updates the purchase and its stock lots together", async () => {
    const result = await updatePurchaseInvoiceNumber(
      "business-id",
      "purchase-id",
      "CH-102"
    );

    expect(result).toBe(purchase);
    expect(purchase.invoiceNumber).toBe("CH-102");
    expect(purchase.save).toHaveBeenCalledWith({ session });
    expect(mocks.StockLot.updateMany).toHaveBeenCalledWith(
      {
        businessId: "business-id",
        sourceType: "purchase",
        sourceId: "purchase-id"
      },
      { $set: { invoiceNumber: "CH-102" } },
      { session }
    );
    expect(session.endSession).toHaveBeenCalled();
  });

  it("rejects an invoice number already used by another purchase", async () => {
    mocks.Purchase.exists.mockReturnValue({
      session: vi.fn().mockResolvedValue({ _id: "another-purchase" })
    });

    await expect(
      updatePurchaseInvoiceNumber("business-id", "purchase-id", "CH-102")
    ).rejects.toMatchObject({
      statusCode: 409,
      message: "A purchase with this invoice number already exists"
    });
    expect(purchase.save).not.toHaveBeenCalled();
    expect(mocks.StockLot.updateMany).not.toHaveBeenCalled();
  });
});
