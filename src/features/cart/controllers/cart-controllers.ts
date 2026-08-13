import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response-utils";
import {
  addToCartService,
  findCartService,
  syncCartService,
  deleteCartItemService,
  updateCartItemQuantityService,
} from "../services/cart-services";
import { CART_MESSAGES } from "../constants/cart-constants";

export const addToCartController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user!.id;

    const { productId, color, size, quantity } = req.body;

    await addToCartService(userId, productId, color, size, quantity);

    return sendSuccess({
      res,
      statusCode: 201,
      message: CART_MESSAGES.SUCCESS_ADD_ITEM_TO_CART,
    });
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
    const userId = req.user!.id;

    const { cartItems } = req.body;

    await syncCartService(userId, cartItems);

    return sendSuccess({ res, message: CART_MESSAGES.SUCCESS_SYNC_CART });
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
    const userId = req.user!.id;

    const cart = await findCartService(userId);

    sendSuccess({
      res,
      data: cart,
      message: CART_MESSAGES.SUCCESS_GET_CART,
    });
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
    const userId = req.user!.id;
    const cartItemId = Number(req.params.cartItemId);

    await deleteCartItemService(cartItemId, userId);

    sendSuccess({
      res,
      message: CART_MESSAGES.SUCCESS_DELETE_CART_ITEM,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCartItemQuantityController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cartItemId = Number(req.params.cartItemId);
    const { quantity } = req.body;
    const userId = req.user!.id;

    await updateCartItemQuantityService(userId, cartItemId, quantity);

    sendSuccess({
      res,
      message: CART_MESSAGES.SUCCESS_UPDATE_CART_ITEM_QUANTITY,
    });
  } catch (error) {
    next(error);
  }
};
