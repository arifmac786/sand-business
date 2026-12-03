import { z } from "zod";

export const createSaleSchema = z.object({
  body: z.object({
    customerId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    saleDate: z.coerce.date(),
    invoiceNumber: z.string().trim().min(1).max(100).optional(),
    vehicleNumber: z.string().trim().max(50).optional(),
    receivedAmount: z.number().int().nonnegative().optional().default(0),
    receiptAccountId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
    notes: z.string().trim().max(1000).optional(),
    items: z.array(
      z.object({
        description: z.string().trim().max(500).optional(),
        stockLotId: z.string().regex(/^[0-9a-fA-F]{24}$/),
        quantity: z.number().int().positive(),
        unit: z.string().trim().min(1).max(30),
        baseQuantity: z.number().int().positive(),
        rate: z.number().int().nonnegative()
      })
    ).min(1)
  })
});
