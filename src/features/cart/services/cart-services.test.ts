import { beforeEach } from "node:test";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "../../../lib/prisma";
import {
  mockCart,
  mockCartItems,
  mockCartItemsLocal,
  mockProductList,
  mockUserData,
  mockVariant,
} from "../../../tests/mockData";
import {
  addToCartService,
  deleteCartItemService,
  findCartService,
  syncCartService,
} from "../services/cart-services";
import { findUserByIdService } from "../../auth/services/auth-services";
import { BadRequestError, NotFoundError } from "../../../errors/custom-errors";
import { findProductVariantService } from "../../product/services/product-services";
import { AUTH_MESSAGES } from "../../auth/constants/auth-constants";
import { CART_MESSAGES } from "../constants/cart-constants";

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    cart: {
      findFirst: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("../../auth/services/auth-services", () => ({
  findUserByIdService: vi.fn(),
}));

vi.mock("../../product/services/product-services", () => ({
  findProductVariantService: vi.fn(),
}));

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    cart: {
      findFirst: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
    },
    cartItem: {
      delete: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

const mockTx = {
  cartItem: {
    findFirst: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn(),
  },
  cart: { findUnique: vi.fn() },
  productVariant: { findMany: vi.fn() },
};

describe("cart services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("findCartService", () => {
    it("should return correct cart on success", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(mockCart);

      const res = await findCartService(mockCart.userId);

      expect(res).toBe(mockCart);
    });
  });

  describe("addToCartService", () => {
    const mockParams = {
      userId: mockCart.userId,
      productId: mockProductList[0]!.id,
      color: "Red",
      size: "S",
      quantity: 1,
    };

    it("should throw error when user is not found", async () => {
      vi.mocked(findUserByIdService).mockResolvedValue(null);

      try {
        await addToCartService(
          mockParams.userId,
          mockParams.productId,
          mockParams.color,
          mockParams.size,
          mockParams.quantity,
        );
      } catch (error: any) {
        expect(error).instanceOf(NotFoundError);
        expect(error.message).toBe(AUTH_MESSAGES.UNAUTHORIZED);
      }
    });

    it("should throw error when user select product with stock quantity = 0", async () => {
      vi.mocked(findUserByIdService).mockResolvedValue(mockUserData);

      vi.mocked(findProductVariantService).mockResolvedValue(
        mockProductList[0]?.variants[4],
      ); //stockQuantity = 0

      try {
        await addToCartService(
          mockParams.userId,
          mockParams.productId,
          mockParams.color,
          mockParams.size,
          mockParams.quantity,
        );
      } catch (error: any) {
        expect(error).instanceOf(BadRequestError);
        expect(error.message).toBe(CART_MESSAGES.EXCEEDED_QUANTITY);
      }
    });

    it("should throw error when requested quantity exceeds available stock", async () => {
      vi.mocked(findUserByIdService).mockResolvedValue(mockUserData);

      vi.mocked(findProductVariantService).mockResolvedValue(
        mockProductList[0]?.variants[0],
      );

      vi.mocked(prisma.cart.findFirst).mockResolvedValue(mockCart);

      vi.mocked(prisma.$transaction).mockImplementation(
        async (callback: any) => {
          return await callback(mockTx);
        },
      );

      vi.mocked(mockTx.cartItem.findFirst).mockResolvedValue(mockCartItems[0]);

      try {
        await addToCartService(
          mockParams.userId,
          mockParams.productId,
          mockParams.color,
          mockParams.size,
          99,
        );
      } catch (error: any) {
        expect(error).instanceOf(BadRequestError);
        expect(error.message).toBe(CART_MESSAGES.EXCEEDED_QUANTITY);
      }
    });

    it("should  update add existed item quantity plus 1 and return cart on success", async () => {
      vi.mocked(findUserByIdService).mockResolvedValue(mockUserData);

      vi.mocked(findProductVariantService).mockResolvedValue(
        mockProductList[0]?.variants[1],
      );

      vi.mocked(prisma.cart.findFirst).mockResolvedValue(mockCart);

      vi.mocked(prisma.$transaction).mockImplementation(
        async (callback: any) => {
          return await callback(mockTx);
        },
      );

      vi.mocked(mockTx.cartItem.findFirst).mockResolvedValue(mockCartItems[1]);

      const updateCartItem = {
        ...mockCartItems[1],
        quantity: mockCartItems[1]!.quantity + 1,
      };

      vi.mocked(mockTx.cartItem.update).mockResolvedValue(updateCartItem);
      vi.mocked(mockTx.cart.findUnique).mockResolvedValue(mockCart);

      const res = await addToCartService(
        mockParams.userId,
        mockParams.productId,
        mockParams.color,
        mockParams.size,
        mockParams.quantity,
      );

      expect(res).toBe(mockCart);
    });

    it("should create new cart and add new item on success", async () => {
      vi.mocked(findUserByIdService).mockResolvedValue(mockUserData);

      vi.mocked(findProductVariantService).mockResolvedValue(
        mockProductList[0]?.variants[1],
      );

      vi.mocked(prisma.cart.findFirst).mockResolvedValue(null);
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(null);

      const newCart = { ...mockCart, items: [] };
      vi.mocked(prisma.cart.create).mockResolvedValue(newCart);

      vi.mocked(prisma.$transaction).mockImplementation(
        async (callback: any) => {
          return await callback(mockTx);
        },
      );

      vi.mocked(mockTx.cartItem.findFirst).mockResolvedValue(null);

      const newItem = { ...mockCartItems[1], quantity: 1 };
      vi.mocked(mockTx.cartItem.create).mockResolvedValue(newItem);

      const resCart = { ...mockCart, items: [newItem] };
      vi.mocked(mockTx.cart.findUnique).mockResolvedValue(resCart);

      const res = await addToCartService(
        mockParams.userId,
        mockParams.productId,
        mockParams.color,
        mockParams.size,
        mockParams.quantity,
      );

      expect(res).toBe(resCart);
    });
  });

  describe("syncCartService", () => {
    beforeEach(() => {
      vi.clearAllMocks();

      vi.mocked(prisma.$transaction).mockImplementation(async (cb: any) => {
        return cb(mockTx);
      });
    });

    it("should create new cart when cart does not exist", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(null);

      vi.mocked(mockTx.cartItem.findMany).mockResolvedValue([]);

      vi.mocked(mockTx.productVariant.findMany).mockResolvedValue(mockVariant);

      vi.mocked(mockTx.cartItem.create).mockResolvedValue({} as any);

      vi.mocked(mockTx.cart.findUnique).mockResolvedValue(mockCart);

      vi.mocked(prisma.cart.create).mockResolvedValue(mockCart);

      const result = await syncCartService(1, mockCartItemsLocal);

      expect(prisma.cart.create).toHaveBeenCalled();
      expect(result).toEqual(mockCart);
    });

    it("should throw when variant is not found", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(mockCart);

      vi.mocked(mockTx.cartItem.findMany).mockResolvedValue([]);

      vi.mocked(mockTx.productVariant.findMany).mockResolvedValue([]);

      await expect(syncCartService(1, mockCartItemsLocal)).rejects.toThrow(
        new NotFoundError(CART_MESSAGES.VARIANT_NOT_FOUND),
      );
    });

    it("should update existing cart item", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(mockCart);

      vi.mocked(mockTx.cartItem.findMany).mockResolvedValue([
        {
          id: 10,
          productVariantId: 1,
          quantity: 2,
        },
      ] as any);

      vi.mocked(mockTx.productVariant.findMany).mockResolvedValue(mockVariant);

      vi.mocked(mockTx.cart.findUnique).mockResolvedValue(mockCart);

      await syncCartService(1, mockCartItemsLocal);

      expect(mockTx.cartItem.update).toHaveBeenCalledWith({
        where: {
          id: 10,
        },
        data: {
          quantity: 3,
        },
      });
    });

    it("should create new cart item", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(mockCart);

      vi.mocked(mockTx.cartItem.findMany).mockResolvedValue([]);

      vi.mocked(mockTx.productVariant.findMany).mockResolvedValue(mockVariant);

      vi.mocked(mockTx.cart.findUnique).mockResolvedValue(mockCart);

      await syncCartService(1, mockCartItemsLocal);

      expect(mockTx.cartItem.create).toHaveBeenCalledWith({
        data: {
          cartId: mockCart.id,
          productVariantId: 1,
          quantity: 1,
        },
      });
    });
  });

  describe("deleteCartItemService", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("should delete item on success", async () => {
      const deletedItem = mockCartItems[0];
      vi.mocked(prisma.cartItem.delete).mockResolvedValue(deletedItem);

      const mockId = 2;
      const result = await deleteCartItemService(mockId);
      expect(prisma.cartItem.delete).toHaveBeenCalledWith({
        where: {
          id: mockId,
        },
      });

      expect(result).toEqual(deletedItem);
    });
  });
});
