import { describe, expect, it } from "vitest";
import { createPurchaseSchema } from "../src/validators/purchaseValidators.js";

describe("createPurchaseSchema", () => {
  it("allows an empty optional payment account for unpaid purchases", () => {
    const result = createPurchaseSchema.safeParse({
      body: {
        supplierId: "507f1f77bcf86cd799439011",
        purchaseDate: "2026-12-03",
        unloadingPlace: "  Main yard  ",
        paidAmount: 0,
        paymentAccountId: "",
        items: [
          {
            quantity: 1,
            unit: "TRACTOR",
            baseQuantity: 1,
            rate: 200000
          }
        ]
      }
    });

    expect(result.success).toBe(true);
    expect(result.data.body.unloadingPlace).toBe("Main yard");
  });
});
