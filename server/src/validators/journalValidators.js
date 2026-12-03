import { z } from "zod";

export const createJournalSchema = z.object({
  body: z.object({
    date: z.coerce.date(),
    description: z.string().trim().min(3).max(1000),
    sourceType: z.string().trim().min(1).max(100).optional(),
    sourceId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
    postingType: z.enum(["manual", "automatic"]).optional(),
    status: z.enum(["draft", "posted"]).optional(),
    lines: z.array(
      z.object({
        accountId: z.string().regex(/^[0-9a-fA-F]{24}$/),
        debit: z.number().int().nonnegative().optional().default(0),
        credit: z.number().int().nonnegative().optional().default(0),
        description: z.string().trim().max(500).optional(),
        partyId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional()
      })
    ).min(2)
  }).refine((value) => {
    const debit = value.lines.reduce((sum, line) => sum + line.debit, 0);
    const credit = value.lines.reduce((sum, line) => sum + line.credit, 0);
    return debit === credit;
  }, { message: "Total debit must equal total credit" })
});

export const reverseJournalSchema = z.object({
  params: z.object({
    journalId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  })
});
