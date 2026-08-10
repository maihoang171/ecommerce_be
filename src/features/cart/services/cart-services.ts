import { Prisma } from "@prisma/client";
import { BadRequestError, NotFoundError } from "../../../errors/custom-errors";
import { prisma } from "../../../lib/prisma";
import { findUserByIdService } from "../../auth/services/auth-services";
import { findProductVariantService } from "../../product/services/product-services";
import {
  createCartService,
  findItemInCart,
  findCartWithItemsService,
} from "../utils/cart-utils";
import { AUTH_MESSAGES } from "../../auth/constants/auth-constants";
import { CART_MESSAGES } from "../constants/cart-constants";

export const findCartService = async (userId: number) => {
  return await prisma.cart.findUnique({
    where: {
      userId,
    },
    select: {
      id: true,
      items: {
        select: {
          id: true,
          quantity: true,
          productVariant: {
            select: {
              id: true,
              color: true,
              size: true,
              stockQuantity: true,
              product: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  discountPrice: true,
                  images: true,
                },
              },
            },
          },
        },
      },
    },
  });
};

export const addToCartService = async (
  userId: number,
  productId: number,
  color: string,
  size: string,
  quantity: number,
) => {
  const user = await findUserByIdService(userId);
  if (!user) {
    throw new NotFoundError(AUTH_MESSAGES.UNAUTHORIZED);
  }

  const variant = await findProductVariantService(productId, color, size);
  if (variant.stockQuantity === 0) {
    throw new BadRequestError(CART_MESSAGES.EXCEEDED_QUANTITY);
  }

  let cart = await findCartService(userId);

  if (!cart) {
    cart = await createCartService(userId);
  }

  return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const itemInCart = await findItemInCart(tx, variant.id, cart.id);
    if (itemInCart) {
      if (itemInCart.quantity + quantity > variant.stockQuantity) {
        throw new BadRequestError(CART_MESSAGES.EXCEEDED_QUANTITY);
      }

      await tx.cartItem.update({
        where: {
          id: itemInCart.id,
        },
        data: {
          quantity: itemInCart.quantity + quantity,
        },
      });
    } else {
      await tx.cartItem.create({
        data: {
          productVariantId: variant.id,
          quantity,
          cartId: cart.id,
        },
      });
    }

    return findCartWithItemsService(cart.id, tx);
  });
};

interface ICartItemPayload {
  productId: number;
  quantity: number;
  color: string;
  size: string;
}

export const syncCartService = async (
  userId: number,
  cartItems: ICartItemPayload[],
) => {
  let cart = await findCartService(userId);

  if (!cart) {
    cart = await createCartService(userId);
  }

  return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const existingItems = await tx.cartItem.findMany({
      where: {
        cartId: cart.id,
      },
    });

    const cartItemMap = new Map(
      existingItems.map((item) => [item.productVariantId, item]),
    );

    const variants = await tx.productVariant.findMany({
      where: {
        OR: cartItems.map((item) => ({
          productId: item.productId,
          color: item.color,
          size: item.size,
        })),
      },
    });

    const variantMap = new Map(
      variants.map((v) => [`${v.productId}-${v.color}-${v.size}`, v]),
    );

    for (const newItem of cartItems) {
      const key = `${newItem.productId}-${newItem.color}-${newItem.size}`;

      const variant = variantMap.get(key);

      if (!variant) {
        throw new NotFoundError(CART_MESSAGES.VARIANT_NOT_FOUND);
      }

      const existingItem = cartItemMap.get(variant.id);

      if (existingItem) {
        await tx.cartItem.update({
          where: {
            id: existingItem.id,
          },
          data: {
            quantity: newItem.quantity + existingItem.quantity,
          },
        });
      } else {
        const created = await tx.cartItem.create({
          data: {
            productVariantId: variant.id,
            quantity: newItem.quantity,
            cartId: cart.id,
          },
        });

        cartItemMap.set(variant.id, created);
      }
    }

    return findCartWithItemsService(cart.id, tx);
  });
};

export const deleteCartItemService = async (cartItemId: number) => {
  return await prisma.cartItem.delete({
    where: {
      id: cartItemId,
    },
  });
};
