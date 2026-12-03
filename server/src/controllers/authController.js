import { ApiResponse } from "../utils/ApiResponse.js";
import { signAuthToken } from "../utils/tokens.js";
import { getAuthCookieOptions } from "../utils/cookies.js";
import { loginUser, registerUser } from "../services/authService.js";
import { recordAudit } from "../services/auditService.js";

export async function register(req, res) {
  const user = await registerUser(req.body);
  const token = signAuthToken(user._id);

  res.cookie("access_token", token, getAuthCookieOptions());
  await recordAudit({
    userId: user._id,
    action: "USER_REGISTERED",
    entityType: "User",
    entityId: user._id,
    newData: { name: user.name, email: user.email },
    req
  });

  const response = new ApiResponse(
    201,
    { user },
    "Registration successful"
  );
  res.status(response.statusCode).json(response.body);
}

export async function login(req, res) {
  const user = await loginUser(req.body);
  const token = signAuthToken(user._id);

  res.cookie("access_token", token, getAuthCookieOptions());
  await recordAudit({
    userId: user._id,
    action: "USER_LOGIN",
    entityType: "User",
    entityId: user._id,
    req
  });

  const response = new ApiResponse(200, { user }, "Login successful");
  res.status(response.statusCode).json(response.body);
}

export function getCurrentUser(req, res) {
  const response = new ApiResponse(
    200,
    { user: req.user },
    "Current user retrieved"
  );
  res.status(response.statusCode).json(response.body);
}

export function logout(_req, res) {
  res.clearCookie("access_token", {
    ...getAuthCookieOptions(),
    maxAge: undefined
  });

  const response = new ApiResponse(200, {}, "Logout successful");
  res.status(response.statusCode).json(response.body);
}
