import express from "express";
import {
  addToCartController,
  syncCartController,
  getCartController,
  deleteCartItemController,
  updateCartItemQuantityController,
} from "../features/cart/controllers/cart-controllers";
import { authenticateJwt } from "../middlewares/authenticate-jwt";
import { validate } from "../middlewares/validate";
import {
  addToCartSchema,
  deleteCartItemSchema,
  syncCartSchema,
  updateCartItemQuantitySchema,
} from "../features/cart/schemas/cart-schemas";

const cartRouter = express.Router();

cartRouter.use(authenticateJwt);

cartRouter.post("", validate(addToCartSchema), addToCartController);
cartRouter.post("/sync", validate(syncCartSchema), syncCartController);
cartRouter.get("", getCartController);
cartRouter.delete(
  "/items/:cartItemId",
  validate(deleteCartItemSchema),
  deleteCartItemController,
);
cartRouter.patch(
  "/items/:cartItemId",
  validate(updateCartItemQuantitySchema),
  updateCartItemQuantityController,
);
export default cartRouter;
