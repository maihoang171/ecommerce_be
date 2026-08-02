import jwt from "jsonwebtoken";
import type { Response } from "express-serve-static-core";
import { createRefreshTokenService } from "../services/auth-services";
import { requireJwtSecret } from "./jwt-utils";

export const generateAndSetAccessToken = (user: {
  id: number;
  username: string;
  isAdmin: boolean;
}) => {
  const payload = {
    id: user.id,
    username: user.username,
    isAdmin: user.isAdmin,
  };

  const JWT_SECRET = requireJwtSecret()

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: "1h",
  });
};

export const generateAndSetRefreshToken = async (
  res: Response,
  user: { id: number },
) => {
  const payload = {
    id: user.id,
  };

  const JWT_SECRET = requireJwtSecret()

  const sevenDay = 7 * 24 * 60 * 60 * 1000;
  const refreshToken = jwt.sign(payload, JWT_SECRET, {
    expiresIn: "7d",
  });

  await createRefreshTokenService(user.id, refreshToken);

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: sevenDay,
    path: "/api/v1/auth/refresh-token",
  });
};
