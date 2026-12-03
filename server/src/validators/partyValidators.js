import { z } from "zod";

export const createPartySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(150),
    phone: z.string().trim().max(30).optional(),
    email: z.string().trim().email().max(254).or(z.literal("")).optional(),
    address: z.string().trim().max(500).optional(),
    gstin: z.string().trim().max(15).optional(),
    partyType: z.enum(["Supplier", "Customer", "Both"]),
    openingBalance: z.number().int().nonnegative().optional(),
    balanceType: z.enum(["Debit", "Credit"]).optional(),
    notes: z.string().trim().max(1000).optional()
  })
});

export const updatePartySchema = z.object({
  params: z.object({
    partyId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  body: z.object({
    name: z.string().trim().min(2).max(150).optional(),
    phone: z.string().trim().max(30).optional(),
    email: z.string().trim().email().max(254).or(z.literal("")).optional(),
    address: z.string().trim().max(500).optional(),
    gstin: z.string().trim().max(15).optional(),
    partyType: z.enum(["Supplier", "Customer", "Both"]).optional(),
    notes: z.string().trim().max(1000).optional(),
    isActive: z.boolean().optional()
  })
});

export const partyLedgerSchema = z.object({
  params: z.object({
    partyId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  query: z.object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
});
