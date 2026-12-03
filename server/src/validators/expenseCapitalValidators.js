import { z } from "zod";

export const createExpenseSchema = z.object({
  body: z.object({
    category: z.enum([
      "Transport",
      "Labour",
      "Fuel",
      "Loading",
      "Unloading",
      "Office",
      "Rent",
      "Maintenance",
      "Other"
    ]),
    amount: z.number().int().positive(),
    paymentAccountId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    expenseDate: z.coerce.date(),
    description: z.string().trim().min(3).max(1000),
    attachmentUrl: z.string().trim().url().max(2048).optional()
  })
});

export const createCapitalSchema = z.object({
  body: z.object({
    transactionType: z.enum(["CapitalContribution", "OwnerDrawings"]),
    accountId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    amount: z.number().int().positive(),
    date: z.coerce.date(),
    description: z.string().trim().max(1000).optional()
  })
});
