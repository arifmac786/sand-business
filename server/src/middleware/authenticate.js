import { ApiError } from "../utils/ApiError.js";
import { verifyAuthToken } from "../utils/tokens.js";
import { User } from "../models/User.js";

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.access_token;

    if (!token) {
      throw new ApiError(401, "Authentication required");
    }

    const payload = verifyAuthToken(token);
    const user = await User.findById(payload.sub).select("+passwordHash");

    if (!user || !user.isActive) {
      throw new ApiError(401, "Invalid or inactive account");
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return next(new ApiError(401, "Invalid or expired session"));
    }
    return next(error);
  }
}
