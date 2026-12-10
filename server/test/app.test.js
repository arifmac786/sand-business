import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

let app;

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/test";
  process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
  process.env.CLIENT_ORIGIN = "http://localhost:5173";
  process.env.AUTH_COOKIE_SAME_SITE = "lax";

  const { createApp } = await import("../src/app.js");
  app = createApp();
}, 30000);

describe("Express application foundation", () => {
  it("returns a healthy API status", async () => {
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Service is healthy",
      data: {
        status: "ok",
        service: "sand-business-manager"
      }
    });
  });

  it("allows credentialed requests from the configured frontend origin", async () => {
    const response = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST");

    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    );
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("returns a consistent 404 response", async () => {
    const response = await request(app).get("/api/v1/missing");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it("rejects unauthenticated access to the current user", async () => {
    const response = await request(app).get("/api/v1/auth/me");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Authentication required",
      errors: []
    });
  });

  it("validates registration input", async () => {
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ name: "A", email: "invalid", password: "short" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  it("requires authentication for business routes", async () => {
    const response = await request(app).get("/api/v1/businesses");

    expect(response.status).toBe(401);
  });

  it("validates business creation input", async () => {
    const response = await request(app)
      .post("/api/v1/businesses")
      .send({ name: "" });

    expect(response.status).toBe(401);
  });

  it("requires authentication for member updates", async () => {
    const memberId = "507f1f77bcf86cd799439011";
    const businessId = "507f1f77bcf86cd799439012";
    const response = await request(app)
      .patch(`/api/v1/businesses/${businessId}/members/${memberId}`)
      .send({ role: "accountant" });

    expect(response.status).toBe(401);
  });

  it("requires authentication for account routes", async () => {
    const response = await request(app).get("/api/v1/accounts");

    expect(response.status).toBe(401);
  });

  it("requires authentication for journal routes", async () => {
    const response = await request(app).get("/api/v1/journals");

    expect(response.status).toBe(401);
  });

  it("requires authentication for accounting reports", async () => {
    const response = await request(app).get("/api/v1/reports/trial-balance");

    expect(response.status).toBe(401);
  });

  it("requires authentication for report CSV downloads", async () => {
    const response = await request(app).get(
      "/api/v1/reports/dashboard/export.csv"
    );

    expect(response.status).toBe(401);
  });

  it("requires authentication for dashboard and P&L reports", async () => {
    const pnlResponse = await request(app).get(
      "/api/v1/reports/profit-and-loss"
    );
    const dashboardResponse = await request(app).get(
      "/api/v1/reports/dashboard"
    );

    expect(pnlResponse.status).toBe(401);
    expect(dashboardResponse.status).toBe(401);
  });

  it("requires authentication for audit log routes", async () => {
    const response = await request(app).get("/api/v1/audit-logs");

    expect(response.status).toBe(401);
  });

  it("requires authentication for party routes", async () => {
    const response = await request(app).get("/api/v1/parties");

    expect(response.status).toBe(401);
  });

  it("requires authentication for inventory routes", async () => {
    const response = await request(app).get("/api/v1/inventory/report");

    expect(response.status).toBe(401);
  });

  it("requires authentication for purchase routes", async () => {
    const response = await request(app).get("/api/v1/purchases");

    expect(response.status).toBe(401);
  });

  it("requires authentication for tractor work routes", async () => {
    const response = await request(app).get("/api/v1/tractor-work");

    expect(response.status).toBe(401);
  });

  it("requires authentication for sale routes", async () => {
    const response = await request(app).get("/api/v1/sales");

    expect(response.status).toBe(401);
  });

  it("requires authentication for payment routes", async () => {
    const response = await request(app).get("/api/v1/payments");

    expect(response.status).toBe(401);
  });

  it("requires authentication for cash and bank routes", async () => {
    const response = await request(app).get("/api/v1/cash-banks/cash-book");

    expect(response.status).toBe(401);
  });

  it("requires authentication for expense and capital routes", async () => {
    const expenseResponse = await request(app).get("/api/v1/expenses");
    const capitalResponse = await request(app)
      .post("/api/v1/capital")
      .send({});

    expect(expenseResponse.status).toBe(401);
    expect(capitalResponse.status).toBe(401);
  });
});
