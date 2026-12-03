import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/User.js";

export async function registerUser({ name, email, password }) {
  const normalizedEmail = email.toLowerCase();
  const existing = await User.exists({ email: normalizedEmail });

  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const user = new User({ name, email: normalizedEmail });
  user.password = password;
  await user.save();

  return user;
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+passwordHash"
  );

  if (!user || !user.isActive) {
    throw new ApiError(401, "Invalid email or password");
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    throw new ApiError(401, "Invalid email or password");
  }

  return user;
}
