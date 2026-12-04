import { afterEach, describe, expect, it, vi } from "vitest";

const envKeys = [
  "NODE_ENV",
  "MONGODB_URI",
  "JWT_SECRET",
  "CLIENT_ORIGIN",
  "AUTH_COOKIE_SAME_SITE"
];
const originalEnv = Object.fromEntries(
  envKeys.map((key) => [key, process.env[key]])
);

afterEach(() => {
  for (const key of envKeys) {
    if (originalEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnv[key];
    }
  }
  vi.resetModules();
});

describe("authentication cookie options", () => {
  it("supports secure cross-site cookies when explicitly configured", async () => {
    process.env.NODE_ENV = "production";
    process.env.MONGODB_URI = "mongodb://localhost/test";
    process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
    process.env.CLIENT_ORIGIN = "https://app.example.com";
    process.env.AUTH_COOKIE_SAME_SITE = "none";
    vi.resetModules();

    const { getAuthCookieOptions } = await import("../src/utils/cookies.js");

    expect(getAuthCookieOptions()).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/"
    });
  });
});
