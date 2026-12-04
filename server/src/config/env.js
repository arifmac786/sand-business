import "dotenv/config";

const nodeEnv = process.env.NODE_ENV || "development";
const authCookieSameSite =
  process.env.AUTH_COOKIE_SAME_SITE ||
  (nodeEnv === "production" ? "strict" : "lax");
const validSameSiteValues = ["strict", "lax", "none"];

const required = ["MONGODB_URI", "JWT_SECRET"];
if (nodeEnv === "production") {
  required.push("CLIENT_ORIGIN");
}

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

if (!validSameSiteValues.includes(authCookieSameSite)) {
  throw new Error(
    "AUTH_COOKIE_SAME_SITE must be one of: strict, lax, none"
  );
}

if (nodeEnv !== "production" && authCookieSameSite === "none") {
  throw new Error("AUTH_COOKIE_SAME_SITE=none requires production HTTPS");
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  authCookieSameSite
};
