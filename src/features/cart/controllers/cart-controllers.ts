import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response-utils";
import {
  addToCartService,
  syncCartService,
} from "../services/cart-services";
import { BadRequestError } from "../../../errors/custom-errors";

export const addToCartController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    const { productId, color, size } = req.body;

    const numericUserId = Number(userId);
    const numericProductId = Number(productId);

    if (isNaN(numericUserId) || isNaN(numericProductId)) {
      throw new BadRequestError("User id or product id must be valid number!");
    }

    const cart = await addToCartService(
      numericUserId,
      numericProductId,
      color,
      size,
    );

    return sendSuccess(res, 201, cart);
  } catch (error) {
    next(error);
  }
};

export const syncCartController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;

    const numericUserId = Number(userId);

    if (isNaN(numericUserId)) {
      throw new BadRequestError("User id must be valid number!");
    }

    const { cartItems } = req.body;
    if (!cartItems || !Array.isArray(cartItems)) {
      throw new BadRequestError("Invalid cart items format");
    }

    const cart = await syncCartService(numericUserId, cartItems);

    return sendSuccess(res, 200, cart);
  } catch (error) {
    next(error);
  }
};
