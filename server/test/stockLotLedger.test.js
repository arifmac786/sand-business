import { describe, expect, it } from "vitest";
import { buildStockLotsFromHistory } from "../src/services/stockLotLedger.js";

describe("buildStockLotsFromHistory", () => {
  it("uses purchase invoice numbers and subtracts historical sales FIFO", () => {
    const lots = buildStockLotsFromHistory({
      businessId: "business-1",
      purchases: [
        {
          _id: "purchase-1",
          purchaseNumber: "PUR-1",
          invoiceNumber: "SUP-100",
          supplierId: "supplier-1",
          purchaseDate: "2026-01-01",
          items: [
            {
              description: "River sand",
              unit: "TRACTOR",
              baseQuantity: 10
            }
          ]
        },
        {
          _id: "purchase-2",
          purchaseNumber: "PUR-2",
          invoiceNumber: "SUP-200",
          supplierId: "supplier-1",
          purchaseDate: "2026-01-02",
          items: [
            {
              description: "River sand",
              unit: "TRACTOR",
              baseQuantity: 8
            }
          ]
        }
      ],
      sales: [
        {
          _id: "sale-1",
          items: [{ baseQuantity: 12 }]
        }
      ],
      movements: [
        {
          movementType: "PURCHASE",
          sourceId: "purchase-1",
          date: "2026-01-01"
        },
        {
          movementType: "PURCHASE",
          sourceId: "purchase-2",
          date: "2026-01-02"
        },
        {
          movementType: "SALE",
          sourceId: "sale-1",
          baseQuantity: -12,
          date: "2026-01-03"
        }
      ]
    });

    expect(lots.map(({ invoiceNumber, availableBaseQuantity }) => [
      invoiceNumber,
      availableBaseQuantity
    ])).toEqual([
      ["SUP-100", 0],
      ["SUP-200", 6]
    ]);
  });

  it("does not consume stock from purchases made after a sale", () => {
    const lots = buildStockLotsFromHistory({
      businessId: "business-1",
      purchases: [{
        _id: "purchase-1",
        purchaseNumber: "PUR-1",
        purchaseDate: "2026-01-02",
        items: [{ description: "Sand", unit: "M3", baseQuantity: 10 }]
      }],
      sales: [{ _id: "sale-1", items: [{ baseQuantity: 4 }] }],
      movements: [
        {
          movementType: "SALE",
          sourceId: "sale-1",
          baseQuantity: -4,
          date: "2026-01-01"
        },
        {
          movementType: "PURCHASE",
          sourceId: "purchase-1",
          date: "2026-01-02"
        }
      ]
    });

    expect(lots[0].availableBaseQuantity).toBe(10);
  });
});
