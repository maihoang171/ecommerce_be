import express from "express";
import {
  addToCartController,
  syncCartController,
  getCartController,
  deleteCartItemController,
} from "../features/cart/controllers/cart-controllers";
import { authenticateJwt } from "../middlewares/authenticate-jwt";

const cartRouter = express.Router();

cartRouter.post("", authenticateJwt, addToCartController);
cartRouter.post("/sync", authenticateJwt, syncCartController);
cartRouter.get("", authenticateJwt, getCartController);
cartRouter.delete(
  "/items/:cartItemId",
  authenticateJwt,
  deleteCartItemController,
);

export default cartRouter;
