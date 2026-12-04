import { env } from "../config/env.js";

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure:true,
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  };
}
