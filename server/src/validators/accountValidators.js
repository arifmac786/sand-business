import { z } from "zod";

const accountType = z.enum([
  "Asset",
  "Liability",
  "Equity",
  "Income",
  "Expense"
]);

export const createAccountSchema = z.object({
  body: z.object({
    code: z.string().trim().min(1).max(30),
    name: z.string().trim().min(1).max(150),
    type: accountType,
    normalBalance: z.enum(["Debit", "Credit"]),
    notes: z.string().trim().max(500).optional(),
    parentId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional()
  }).refine(
    (value) =>
      ((value.type === "Asset" || value.type === "Expense") &&
        value.normalBalance === "Debit") ||
      ((value.type === "Liability" ||
        value.type === "Equity" ||
        value.type === "Income") &&
        value.normalBalance === "Credit"),
    { message: "normalBalance must match the account type" }
  )
});

export const updateAccountSchema = z.object({
  params: z.object({
    accountId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  body: z.object({
    name: z.string().trim().min(1).max(150).optional(),
    notes: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional()
  }).refine(
    (value) =>
      value.name !== undefined ||
      value.notes !== undefined ||
      value.isActive !== undefined,
    { message: "Provide at least one field to update" }
  )
});
