import bcrypt from "bcryptjs";
import { nowIso } from "../utils.js";

export async function login(models, username, password) {
  const user = await models.User.findOne({ where: { username } });
  if (!user) {
    const error = new Error("Invalid username or password");
    error.statusCode = 401;
    throw error;
  }

  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
    const error = new Error("Account locked for 15 minutes after 5 consecutive failures");
    error.statusCode = 423;
    throw error;
  }

  const matched = await bcrypt.compare(password, user.passwordHash);
  if (!matched) {
    user.failedLoginCount += 1;
    if (user.failedLoginCount >= 5) {
      user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      user.failedLoginCount = 0;
    }
    await user.save();
    const error = new Error("Invalid username or password");
    error.statusCode = 401;
    throw error;
  }

  user.failedLoginCount = 0;
  user.lockedUntil = null;
  await user.save();

  return {
    token: `demo-${user.id}-${nowIso()}`,
    user: {
      id: user.id,
      username: user.username,
      role: user.role
    }
  };
}
