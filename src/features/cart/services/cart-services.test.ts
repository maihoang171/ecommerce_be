import { describe, expect, it, vi, beforeEach } from "vitest";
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
  updateCartItemQuantityService,
} from "../services/cart-services";
import { findUserByIdService } from "../../auth/services/auth-services";
import { BadRequestError, NotFoundError } from "../../../errors/custom-errors";
import { findProductVariantService } from "../../product/services/product-services";
import { AUTH_MESSAGES } from "../../auth/constants/auth-constants";
import { CART_MESSAGES } from "../constants/cart-constants";
import { PRODUCT_MESSAGES } from "../../product/constant/product-constants";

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
      findFirst: vi.fn(),
      update: vi.fn(),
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
          99, //exceed quantity
        );
      } catch (error: any) {
        expect(error).instanceOf(BadRequestError);
        expect(error.message).toBe(CART_MESSAGES.EXCEEDED_QUANTITY);
      }
    });

    it("should update existed item quantity  and return cart on success", async () => {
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

      const existingCartItem = mockCartItems[1];
      vi.mocked(mockTx.cartItem.findFirst).mockResolvedValue(existingCartItem);

      const res = await addToCartService(
        mockParams.userId,
        mockParams.productId,
        mockParams.color,
        mockParams.size,
        mockParams.quantity,
      );

      const expectedTargetQty =
        existingCartItem!.quantity + mockParams.quantity;

      expect(mockTx.cartItem.update).toHaveBeenCalledWith({
        where: {
          id: existingCartItem!.id,
        },
        data: {
          quantity: expectedTargetQty,
        },
      });

      expect(mockTx.cartItem.update).toHaveBeenCalledTimes(1);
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

      await addToCartService(
        mockParams.userId,
        mockParams.productId,
        mockParams.color,
        mockParams.size,
        mockParams.quantity,
      );
    });
  });

  describe("syncCartService", () => {
    beforeEach(() => {
      vi.clearAllMocks();

      vi.mocked(prisma.$transaction).mockImplementation(async (cb: any) => {
        return cb(mockTx);
      });
    });

    const mockUserId = 1;
    it("should return when cart items length is equal 0", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(mockCart);

      await syncCartService(mockUserId, []);

      expect(mockTx.cartItem.findMany).not.toHaveBeenCalled();
    });

    it("should create new cart when cart does not exist", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(null);

      vi.mocked(mockTx.cartItem.findMany).mockResolvedValue([]);

      vi.mocked(mockTx.productVariant.findMany).mockResolvedValue(mockVariant);

      vi.mocked(mockTx.cartItem.create).mockResolvedValue({} as any);

      vi.mocked(mockTx.cart.findUnique).mockResolvedValue(mockCart);

      vi.mocked(prisma.cart.create).mockResolvedValue(mockCart);

      await syncCartService(1, mockCartItemsLocal);

      expect(prisma.cart.create).toHaveBeenCalled();
    });

    it("should throw when variant is not found", async () => {
      vi.mocked(prisma.cart.findUnique).mockResolvedValue(mockCart);

      vi.mocked(mockTx.cartItem.findMany).mockResolvedValue([]);

      vi.mocked(mockTx.productVariant.findMany).mockResolvedValue([]);

      await expect(
        syncCartService(mockUserId, mockCartItemsLocal),
      ).rejects.toThrow(new NotFoundError(PRODUCT_MESSAGES.VARIANT_NOT_FOUND));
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

    const mockCartItemId = 2;
    const mockUserId = 1;

    it("should throw NotFoundError when count === 0", async () => {
      vi.mocked(prisma.cartItem.deleteMany).mockResolvedValue({ count: 0 });

      await expect(
        deleteCartItemService(mockCartItemId, mockUserId),
      ).rejects.toThrow(new NotFoundError(CART_MESSAGES.ITEM_NOT_FOUND));
    });

    it("should delete item on success", async () => {
      vi.mocked(prisma.cartItem.deleteMany).mockResolvedValue({ count: 1 });

      await deleteCartItemService(mockCartItemId, mockUserId);

      expect(prisma.cartItem.deleteMany).toHaveBeenCalledWith({
        where: {
          id: mockCartItemId,
          cart: {
            userId: mockUserId,
          },
        },
      });
    });
  });

  describe("updateCartItemQuantityService", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    const mockUserId = mockUserData.id;
    const mockCartItemId = mockCartItems[0]!.id;

    it("should throw error when request quantity exceed stock available", async () => {
      vi.mocked(prisma.cartItem.findFirst).mockResolvedValue(mockCartItems[0]);

      const mockNewQuantity = 100; // invalid quantity

      await expect(
        updateCartItemQuantityService(
          mockUserId,
          mockCartItemId,
          mockNewQuantity,
        ),
      ).rejects.toThrow(BadRequestError);

      expect(prisma.cartItem.findFirst).toHaveBeenCalledWith({
        where: {
          id: mockCartItemId,
          cart: { userId: mockUserId },
        },
        include: {
          productVariant: true,
        },
      });
    });

    it("should update item quantity on success", async () => {
      vi.mocked(prisma.cartItem.findFirst).mockResolvedValue(mockCartItems[0]);

      const mockNewQuantity = 1;
      await updateCartItemQuantityService(
        mockUserId,
        mockCartItemId,
        mockNewQuantity,
      );

      expect(prisma.cartItem.update).toHaveBeenCalledWith({
        where: {
          id: mockCartItemId,
          cart: { userId: mockUserId },
        },
        data: { quantity: mockNewQuantity },
      });
    });
  });
});
