import { describe, expect, it } from "vitest";
import { assertWithinOwnerCapital } from "../src/services/purchaseFunding.js";

describe("purchase Owner Capital funding check", () => {
  it("allows paid-now amounts no greater than the posted credit balance", () => {
    expect(
      assertWithinOwnerCapital(5000, { debit: 1000, credit: 7000 })
    ).toBe(6000);
  });

  it("rejects paid-now amounts greater than the posted credit balance", () => {
    expect(() =>
      assertWithinOwnerCapital(6001, { debit: 1000, credit: 7000 })
    ).toThrow(/Owner Capital balance/);
  });
});
