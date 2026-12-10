import { describe, expect, it, vi } from "vitest";
import { nextDocumentNumber } from "../src/utils/numbering.js";

function createModel(latest) {
  const query = {
    sort: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(latest)
  };
  return {
    findOne: vi.fn().mockReturnValue(query),
    query
  };
}

describe("nextDocumentNumber", () => {
  it("continues after the highest existing number instead of counting records", async () => {
    const model = createModel({ purchaseNumber: "PUR-2026-000009" });

    await expect(
      nextDocumentNumber(model, "business-id", "purchaseNumber", "PUR-2026-")
    ).resolves.toBe("PUR-2026-000010");
    expect(model.findOne).toHaveBeenCalledWith({
      businessId: "business-id",
      purchaseNumber: { $regex: "^PUR-2026-\\d{6}$" }
    });
    expect(model.query.sort).toHaveBeenCalledWith({ purchaseNumber: -1 });
  });

  it("starts at one when no number exists for the current prefix", async () => {
    const model = createModel(null);

    await expect(
      nextDocumentNumber(model, "business-id", "entryNumber", "JE-2026-")
    ).resolves.toBe("JE-2026-000001");
  });
});
