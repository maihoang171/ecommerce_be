import { prisma } from "../../../lib/prisma";
import { NotFoundError } from "../../../errors/custom-errors";
import type { Prisma } from "@prisma/client";
import { PRODUCT_MESSAGES } from "../constant/product-constants";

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

export const findProductVariantService = async (
  productId: number,
  color: string,
  size: string,
  tx?: Prisma.TransactionClient,
) => {
  const product = await findProductService(productId, tx);
  if (!product) {
    throw new NotFoundError(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
  }

  const variant = product?.variants.find(
    (v: any) => v.color === color && v.size === size,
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
