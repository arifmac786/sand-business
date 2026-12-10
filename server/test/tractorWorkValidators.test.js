import { describe, expect, it } from "vitest";
import { createTractorWorkSchema } from "../src/validators/tractorWorkValidators.js";

describe("createTractorWorkSchema", () => {
  const body = {
    workDate: "2026-12-10",
    tractorName: " Tractor 1 ",
    trips: 3,
    ratePerTrip: 250000,
    dieselCost: 50000,
    driverCost: 30000
  };

  it("accepts valid company tractor work and trims its name", () => {
    const result = createTractorWorkSchema.parse({ body });

    expect(result.body.tractorName).toBe("Tractor 1");
    expect(result.body.trips).toBe(3);
  });

  it("rejects fractional trip counts and negative costs", () => {
    expect(createTractorWorkSchema.safeParse({
      body: { ...body, trips: 1.5 }
    }).success).toBe(false);
    expect(createTractorWorkSchema.safeParse({
      body: { ...body, dieselCost: -1 }
    }).success).toBe(false);
  });
});
