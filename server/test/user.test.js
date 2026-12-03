import { describe, expect, it } from "vitest";
import { User } from "../src/models/User.js";

describe("User model", () => {
  it("hashes the virtual password before required-field validation", async () => {
    const user = new User({
      name: "Test User",
      email: "test@example.com"
    });
    user.password = "correct-horse-battery";

    await expect(user.validate()).resolves.toBeUndefined();

    expect(user.passwordHash).toBeTruthy();
    expect(user.passwordHash).not.toBe("correct-horse-battery");
    await expect(user.comparePassword("correct-horse-battery")).resolves.toBe(true);
    expect(user.toJSON()).not.toHaveProperty("passwordHash");
  }, 15000);
});
