import { z } from "zod";

export const seedUnitsSchema = z.object({
  body: z.object({
    units: z.array(
      z.object({
        code: z.string().trim().min(1).max(30),
        name: z.string().trim().min(1).max(100),
        isBaseUnit: z.boolean().optional(),
        toBaseNumerator: z.number().int().positive().nullable().optional(),
        toBaseDenominator: z.number().int().positive().nullable().optional()
      })
    ).optional()
  }).optional()
});

export const stockAdjustmentSchema = z.object({
  body: z.object({
    sourceId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    date: z.coerce.date(),
    unitCode: z.string().trim().min(1).max(30),
    quantity: z.number().int(),
    baseQuantity: z.number().int().positive(),
    costPaisePerBaseUnit: z.number().int().nonnegative().optional(),
    description: z.string().trim().max(500).optional()
  }).refine(
    (value) => value.quantity !== 0,
    { message: "Adjustment quantity cannot be zero" }
  )
});
