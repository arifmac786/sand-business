import { describe, expect, it } from "vitest";
import { createSaleSchema } from "../src/validators/saleValidators.js";

const validSale = {
  body: {
    customerId: "507f1f77bcf86cd799439011",
    saleDate: "2026-12-03",
    invoiceNumber: "SALE-001",
    items: [{
      stockLotId: "507f1f77bcf86cd799439012",
      quantity: 1,
      unit: "TRACTOR",
      baseQuantity: 10,
      rate: 100000
    }]
  }
};

describe("createSaleSchema", () => {
  it("requires a selected stock lot", () => {
    expect(createSaleSchema.safeParse(validSale).success).toBe(true);

    const saleWithoutStockLot = structuredClone(validSale);
    delete saleWithoutStockLot.body.items[0].stockLotId;

    expect(createSaleSchema.safeParse(saleWithoutStockLot).success).toBe(false);
  });

  it("allows the server to generate the sale invoice number", () => {
    const sale = structuredClone(validSale);
    delete sale.body.invoiceNumber;

    expect(createSaleSchema.safeParse(sale).success).toBe(true);
  });
});
