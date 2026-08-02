import type { Cart, CartItem, Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma";

export const findCartService = async (userId: number) : Promise<Cart>=> {
  return await prisma.cart.findFirst({
    where: {
      userId,
    },
  });
};

export const createCartService = async (userId: number) : Promise<Cart> => {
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
) : Promise<CartItem | null> => {
  return await tx.cartItem.findFirst({
    where: {
      productVariantId,
      cartId,
    },
  });
};

export const findCartWithItemsService = async (
  cartId: number,
  tx: Prisma.TransactionClient,
) => {
  return await tx.cart.findUnique({
    where: { id: cartId },
    select: {
      id: true,
      userId: true,
      items: {
        select: {
          id: true,
          quantity: true,
          productVariant: true,
        },
      },
    },
  });
};