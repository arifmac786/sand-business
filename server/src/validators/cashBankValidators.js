import { z } from "zod";

export const cashBankTransferSchema = z.object({
  body: z.object({
    fromAccountId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    toAccountId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    amount: z.number().int().positive(),
    date: z.coerce.date(),
    referenceNumber: z.string().trim().max(100).optional(),
    description: z.string().trim().max(1000).optional()
  }).refine(
    (value) => value.fromAccountId !== value.toAccountId,
    { message: "Transfer accounts must be different" }
  )
});
