import { z } from "zod";

export const dateRangeSchema = z.object({
  query: z.object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
});

export const generalLedgerSchema = z.object({
  params: z.object({
    accountId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  query: z.object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
});

export const openingBalanceSchema = z.object({
  body: z.object({
    date: z.coerce.date(),
    description: z.string().trim().min(3).max(1000).optional(),
    lines: z.array(
      z.object({
        accountId: z.string().regex(/^[0-9a-fA-F]{24}$/),
        debit: z.number().int().nonnegative().optional().default(0),
        credit: z.number().int().nonnegative().optional().default(0),
        description: z.string().trim().max(500).optional()
      })
    ).min(2)
  }).refine((value) => {
    const debit = value.lines.reduce((sum, line) => sum + line.debit, 0);
    const credit = value.lines.reduce((sum, line) => sum + line.credit, 0);
    return debit === credit;
  }, { message: "Total debit must equal total credit" })
});
