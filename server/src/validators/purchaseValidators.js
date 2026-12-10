import { z } from "zod";

export const createPurchaseSchema = z.object({
  body: z.object({
    supplierId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    purchaseDate: z.coerce.date(),
    invoiceNumber: z.string().trim().max(100).optional(),
    vehicleNumber: z.string().trim().max(50).optional(),
    unloadingPlace: z.string().trim().max(150).optional(),
    paidAmount: z.number().int().nonnegative().optional().default(0),
    paymentAccountId: z
      .union([
        z.string().regex(/^[0-9a-fA-F]{24}$/),
        z.literal(""),
        z.null()
      ])
      .optional(),
    notes: z.string().trim().max(1000).optional(),
    items: z.array(
      z.object({
        description: z.string().trim().max(500).optional(),
        quantity: z.number().int().positive(),
        unit: z.string().trim().min(1).max(30),
        baseQuantity: z.number().int().positive(),
        rate: z.number().int().nonnegative()
      })
    ).min(1)
  })
});

export const updatePurchaseInvoiceNumberSchema = z.object({
  params: z.object({
    purchaseId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  body: z.object({
    invoiceNumber: z.string().trim().max(100)
  })
});
