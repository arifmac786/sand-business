import { describe, expect, it, vi } from "vitest";
import { validate } from "../src/middleware/validate.js";
import { loginSchema } from "../src/validators/authValidators.js";

describe("validate middleware", () => {
  it("validates login input without assigning to Express's read-only query", () => {
    const req = {
      body: { email: "  user@example.com  ", password: "password123" },
      params: {},
      get query() {
        return {};
      }
    };
    const next = vi.fn();

    validate(loginSchema)(req, {}, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.body.email).toBe("user@example.com");
    expect(req.body.password).toBe("password123");
  });
});
