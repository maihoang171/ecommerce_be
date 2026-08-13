import type {
  Request,
  Response,
  NextFunction,
} from "express-serve-static-core";
import { userResponseDto } from "../dto/auth-dto";
import { baseUserSchema } from "../schemas/auth-schema";
import {
  registerService,
  loginService,
  findUserByIdService,
  verifyRefreshTokenService,
  logoutService,
} from "../services/auth-services";
import { sendAuthSuccess, sendSuccess } from "../../../utils/response-utils";
import {
  generateAndSetAccessToken,
  generateAndSetRefreshToken,
} from "../utils/token-utils";
import jwt from "jsonwebtoken";
import { UnauthorizedError } from "../../../errors/custom-errors";
import { AUTH_MESSAGES } from "../constants/auth-constants";

export const registerController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = baseUserSchema.parse(req.body);
    const newUser = await registerService(validatedData);

    sendSuccess({
      res,
      statusCode: 201,
      data: userResponseDto(newUser),
      message: AUTH_MESSAGES.SUCCESS_REGISTER,
    });
  } catch (error) {
    next(error);
  }
};

export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = baseUserSchema.parse(req.body);

    const { username, password } = validatedData;
    const user = await loginService(username, password);

    const accessToken = generateAndSetAccessToken(user);
    await generateAndSetRefreshToken(res, user);

    sendAuthSuccess(res, 200, accessToken, userResponseDto(user));
  } catch (error) {
    next(error);
  }
};

export const getMeController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = req.user;
    if (!user) {
      throw new UnauthorizedError(AUTH_MESSAGES.UNAUTHORIZED);
    }

    const userFromDB = await findUserByIdService(user.id);
    if (!userFromDB) {
      throw new UnauthorizedError(AUTH_MESSAGES.UNAUTHORIZED);
    }

    sendSuccess({
      res,
      data: userResponseDto(userFromDB),
      message: AUTH_MESSAGES.SUCCESS_GET_ME,
    });
  } catch (error) {
    next(error);
  }
};

export const refreshTokenController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const oldRefreshToken = req.cookies.refreshToken;
    if (!oldRefreshToken) {
      throw new UnauthorizedError(AUTH_MESSAGES.UNAUTHORIZED);
    }

    let decoded: { id: number };

    try {
      decoded = jwt.verify(oldRefreshToken, process.env.JWT_SECRET!) as {
        id: number;
      };
    } catch (jwtErr) {
      throw new UnauthorizedError(AUTH_MESSAGES.UNAUTHORIZED);
    }

    const isTokenValid = await verifyRefreshTokenService(
      decoded.id,
      oldRefreshToken,
    );

    if (!isTokenValid) {
      throw new UnauthorizedError(AUTH_MESSAGES.UNAUTHORIZED);
    }

    const user = await findUserByIdService(decoded.id);
    if (!user) {
      throw new UnauthorizedError(AUTH_MESSAGES.UNAUTHORIZED);
    }

    const accessToken = generateAndSetAccessToken(user);
    await generateAndSetRefreshToken(res, user);

    sendAuthSuccess(res, 200, accessToken, null);
  } catch (error) {
    next(error);
  }
};

export const logoutController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    let userId = req.user?.id;

    const refreshToken = req.cookies.refreshToken;
    if (!userId && refreshToken) {
      try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET!) as {
          id: number;
        };
        userId = decoded.id;
      } catch (error) {
        console.error(
          "Error verifying refresh token during fallback logout.",
          error,
        );
      }
    }

    if (userId) {
      await logoutService(userId);
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/api/v1/auth/refresh-token",
    });

    sendSuccess({ res, message: AUTH_MESSAGES.LOGOUT_SUCCESS });
  } catch (error) {
    next(error);
  }
};
