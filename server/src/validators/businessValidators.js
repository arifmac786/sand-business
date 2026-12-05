import { z } from "zod";

export const createBusinessSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(150),
    address: z.string().trim().max(500).optional().default(""),
    phone: z.string().trim().max(30).optional().default(""),
    gstin: z.string().trim().max(15).optional().default(""),
    financialYearStartMonth: z.coerce.number().int().min(1).max(12).optional(),
    inventoryValuationMethod: z.literal("WEIGHTED_AVERAGE").optional(),
    allowNegativeStock: z.boolean().optional()
  })
});

export const updateBusinessSchema = z.object({
  params: z.object({
    businessId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  body: z.object({
    name: z.string().trim().min(2).max(150).optional(),
    address: z.string().trim().max(500).optional(),
    phone: z.string().trim().max(30).optional(),
    gstin: z.string().trim().max(15).optional(),
    financialYearStartMonth: z.coerce.number().int().min(1).max(12).optional(),
    inventoryValuationMethod: z.literal("WEIGHTED_AVERAGE").optional(),
    allowNegativeStock: z.boolean().optional()
  })
});

export const memberSchema = z.object({
  params: z.object({
    businessId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  body: z.object({
    email: z.string().trim().email().max(254).optional(),
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    role: z.enum(["owner", "admin", "accountant", "manager", "staff"]),
    status: z.enum(["active", "inactive", "invited"]).optional()
  }).refine((value) => value.email || value.userId, {
    message: "Provide member email or userId"
  })
});

export const updateMemberSchema = z.object({
  params: z.object({
    businessId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    memberId: z.string().regex(/^[0-9a-fA-F]{24}$/)
  }),
  body: z.object({
    role: z.enum(["owner", "admin", "accountant", "manager", "staff"]).optional(),
    status: z.enum(["active", "inactive", "invited"]).optional()
  }).refine((value) => value.role !== undefined || value.status !== undefined, {
    message: "Provide role or status"
  })
});
