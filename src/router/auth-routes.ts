import express from "express";
import {
  registerController,
  loginController,
  getMeController,
  refreshTokenController,
  logoutController,
} from "../features/auth/controllers/auth-controllers";
import { authenticateJwt } from "../middlewares/authenticate-jwt";

const authRouter = express.Router();

authRouter.post("/register", registerController);

authRouter.post("/login", loginController);

authRouter.get("/me", authenticateJwt, getMeController);

authRouter.get("/refresh-token", authenticateJwt, refreshTokenController);

authRouter.post("/logout", logoutController);

export default authRouter;
