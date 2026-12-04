import { env } from "../config/env.js";

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: env.authCookieSameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  };
}
