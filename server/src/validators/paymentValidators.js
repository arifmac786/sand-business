import { z } from "zod";

export const createPaymentSchema = z.object({
  body: z.object({
    partyId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    partyType: z.enum(["Supplier", "Customer"]),
    accountId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    amount: z.number().int().positive(),
    paymentDate: z.coerce.date(),
    referenceNumber: z.string().trim().max(100).optional(),
    note: z.string().trim().max(1000).optional(),
    allocations: z.array(
      z.object({
        invoiceId: z.string().regex(/^[0-9a-fA-F]{24}$/),
        invoiceType: z.enum(["Purchase", "Sale"]),
        amount: z.number().int().positive()
      })
    ).optional().default([])
  })
});
