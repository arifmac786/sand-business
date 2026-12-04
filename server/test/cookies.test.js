import request from "supertest";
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

  it("rejects foreign mutation origins when cross-site cookies are enabled", async () => {
    process.env.NODE_ENV = "production";
    process.env.MONGODB_URI = "mongodb://localhost/test";
    process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
    process.env.CLIENT_ORIGIN = "https://app.example.com";
    process.env.AUTH_COOKIE_SAME_SITE = "none";
    vi.resetModules();

    const { createApp } = await import("../src/app.js");
    const response = await request(createApp())
      .post("/api/v1/auth/login")
      .set("Origin", "https://attacker.example")
      .send({});

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Cross-origin request rejected");
  }, 15000);
});
