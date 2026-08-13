import type { Cart, CartItem, Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma";
import { NotFoundError } from "../../../errors/custom-errors";
import { CART_MESSAGES } from "../constants/cart-constants";

export const createCartService = async (userId: number): Promise<Cart> => {
  return await prisma.cart.create({
    data: {
      userId,
    },
  });
};

export const findItemInCart = async (
  tx: Prisma.TransactionClient,
  productVariantId: number,
  cartId: number,
): Promise<CartItem | null> => {
  return await tx.cartItem.findFirst({
    where: {
      productVariantId,
      cartId,
    },
  });
};

export const findCartItemWithOwnerCheck = async (
  cartItemId: number,
  userId: number,
) => {
  const cartItem = await prisma.cartItem.findFirst({
    where: {
      id: cartItemId,
      cart: { userId },
    },
    include: {
      productVariant: true,
    },
  });

  if (!cartItem) {
    throw new NotFoundError(CART_MESSAGES.ITEM_NOT_FOUND);
  }

  return cartItem;
};
