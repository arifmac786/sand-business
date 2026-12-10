import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  find: vi.fn()
}));

vi.mock("../src/models/TractorWork.js", () => ({
  TractorWork: {
    create: mocks.create,
    find: mocks.find
  }
}));

import {
  createTractorWork,
  listTractorWork
} from "../src/services/tractorWorkService.js";

describe("tractorWorkService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calculates work income and profit from trip rate and costs", async () => {
    const record = {
      businessId: "business-id",
      trips: 3,
      ratePerTrip: 250000,
      dieselCost: 50000,
      driverCost: 30000
    };
    mocks.create.mockResolvedValue({
      toObject: () => record
    });

    const result = await createTractorWork(
      "business-id",
      "user-id",
      {
        ...record,
        workDate: new Date("2026-12-10"),
        tractorName: "Tractor 1"
      }
    );

    expect(result.incomeAmount).toBe(750000);
    expect(result.netProfit).toBe(670000);
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({ createdBy: "user-id" })
    );
  });

  it("reports net loss when operating costs exceed earnings", async () => {
    const record = {
      trips: 1,
      ratePerTrip: 10000,
      dieselCost: 8000,
      driverCost: 5000
    };
    mocks.find.mockReturnValue({
      sort: () => ({
        lean: async () => [record]
      })
    });

    const [result] = await listTractorWork("business-id");

    expect(result.incomeAmount).toBe(10000);
    expect(result.netProfit).toBe(-3000);
    expect(mocks.find).toHaveBeenCalledWith({ businessId: "business-id" });
  });

  it("rejects income totals outside the supported amount range", async () => {
    await expect(
      createTractorWork("business-id", "user-id", {
        workDate: new Date(),
        tractorName: "Tractor 1",
        trips: 2,
        ratePerTrip: Number.MAX_SAFE_INTEGER,
        dieselCost: 0,
        driverCost: 0
      })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
