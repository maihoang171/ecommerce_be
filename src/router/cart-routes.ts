import express from "express";
import {
  addToCartController,
  syncCartController,
} from "../features/cart/controllers/cart-controllers";
import { authenticateJwt } from "../middlewares/authenticate-jwt";
const cartRouter = express.Router();

cartRouter.post("", authenticateJwt, addToCartController);
cartRouter.post("/sync", authenticateJwt, syncCartController);

export default cartRouter;
