import { z } from "zod";

const nonnegativePaise = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

export const createTractorWorkSchema = z.object({
  body: z.object({
    workDate: z.coerce.date(),
    tractorName: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500).optional(),
    trips: z.number().int().positive(),
    ratePerTrip: nonnegativePaise,
    dieselCost: nonnegativePaise,
    driverCost: nonnegativePaise
  })
});
