import { describe, expect, it } from "vitest";
import { summarizeStockMovementTotals } from "../src/services/stockMetrics.js";

describe("summarizeStockMovementTotals", () => {
  it("reports stock additions and sold base quantity separately", () => {
    const totals = summarizeStockMovementTotals([
      { movementType: "PURCHASE", baseQuantity: 20 },
      { movementType: "ADJUSTMENT", baseQuantity: 3 },
      { movementType: "SALE", baseQuantity: -7 },
      { movementType: "ADJUSTMENT", baseQuantity: -2 }
    ]);

    expect(totals).toEqual({
      totalStockReceivedQuantity: 23,
      totalSoldQuantity: 7
    });
  });
});
