import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response-utils";
import {
  addToCartService,
  findCartService,
  syncCartService,
  deleteCartItemService,
} from "../services/cart-services";
import { BadRequestError } from "../../../errors/custom-errors";
import { AUTH_MESSAGES } from "../../auth/constants/auth-constants";
import { PRODUCT_MESSAGES } from "../../product/constant/product-constants";
import { CART_MESSAGES } from "../constants/cart-constants";

export const addToCartController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    const { productId, color, size, quantity } = req.body;
    const numericUserId = Number(userId);
    const numericProductId = Number(productId);

    if (isNaN(numericUserId)) {
      throw new BadRequestError(AUTH_MESSAGES.INVALID_USER_ID);
    }

    if (isNaN(numericProductId)) {
      throw new BadRequestError(PRODUCT_MESSAGES.INVALID_PRODUCT_ID);
    }

    if (quantity <= 0) {
      throw new BadRequestError(PRODUCT_MESSAGES.INVALID_QUANTITY);
    }

    const cart = await addToCartService(
      numericUserId,
      numericProductId,
      color,
      size,
      quantity,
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
      throw new BadRequestError(AUTH_MESSAGES.INVALID_USER_ID);
    }

    const { cartItems } = req.body;
    if (!cartItems || !Array.isArray(cartItems)) {
      throw new BadRequestError(CART_MESSAGES.INVALID_CART_ITEMS);
    }

    const cart = await syncCartService(numericUserId, cartItems);

    return sendSuccess(res, 200, cart);
  } catch (error) {
    next(error);
  }
};

export const getCartController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;

    const numericUserId = Number(userId);

    if (isNaN(numericUserId)) {
      throw new BadRequestError(AUTH_MESSAGES.INVALID_USER_ID);
    }

    const cart = await findCartService(numericUserId);

    sendSuccess(res, 200, cart);
  } catch (error) {
    next(error);
  }
};

export const deleteCartItemController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { cartItemId } = req.params;

    const numericCartItemId = Number(cartItemId);

    if (isNaN(numericCartItemId)) {
      throw new BadRequestError(CART_MESSAGES.INVALID_CART_ITEM_ID);
    }

    await deleteCartItemService(numericCartItemId);

    sendSuccess(res, 200, null, CART_MESSAGES.SUCCESS_DELETE_CART_ITEM);
  } catch (error) {
    next(error);
  }
};
