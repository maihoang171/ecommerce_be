import { prisma } from "../../../lib/prisma";
import { NotFoundError } from "../../../errors/custom-errors";
import type { Prisma, ProductVariant } from "@prisma/client";
import { PRODUCT_MESSAGES } from "../constant/product-constants";
import { includes } from "zod";
import { CART_MESSAGES } from "../../cart/constants/cart-constants";

export const findProductService = async (
  productId: number,
  tx?: Prisma.TransactionClient,
) => {
  const db = tx ?? prisma;
  return await db.product.findFirst({
    where: {
      id: productId,
    },
    include: {
      images: true,
      variants: true,
    },
  });
};

interface IFindVariantOptions {
  cartItemId?: number;
  productId?: number;
  color?: string;
  size?: string;
}
export const findProductVariantService = async (
  options: IFindVariantOptions,
  tx?: Prisma.TransactionClient,
) => {
  const { cartItemId, productId, color, size } = options;
  if (cartItemId) {
    const cartItem = await prisma.cartItem.findUnique({
      where: {
        id: cartItemId,
      },
      include: { productVariant: true },
    });

    if (!cartItem) {
      throw new NotFoundError(CART_MESSAGES.ITEM_NOT_FOUND);
    }

    return cartItem.productVariant;
  }

  const product = await findProductService(Number(productId), tx);
  if (!product) {
    throw new NotFoundError(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
  }

  const variant = product.variants.find(
    (v: ProductVariant) => v.color === color && v.size === size,
  );

  if (!variant) {
    throw new NotFoundError(PRODUCT_MESSAGES.VARIANT_NOT_FOUND);
  }

  return variant;
};

export const findRelatedProductsService = async (productId: number) => {
  const product = await findProductService(productId);
  if (!product) {
    throw new NotFoundError(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
  }

  return await prisma.product.findMany({
    where: { categoryId: product.categoryId, id: { not: productId } },
    include: {
      images: true,
      variants: true,
    },
  });
};

export const searchProductsService = async (query: string) => {
  return await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        {
          name: {
            contains: query,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: query,
            mode: "insensitive",
          },
        },
      ],
    },
    select: {
      id: true,
      name: true,
      price: true,
      discountPrice: true,
      variants: true,
      images: {
        where: { isPrimary: true },
        take: 1,
      },
    },
  });
};
