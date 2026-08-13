import { beforeEach } from "node:test";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "../../../lib/prisma";
import { mockCart, mockCartItems, mockUserData } from "../../../tests/mockData";
import {
  createCartService,
  findCartItemWithOwnerCheck,
  findItemInCart,
} from "../utils/cart-utils";
import { CART_MESSAGES } from "../constants/cart-constants";
import { NotFoundError } from "../../../errors/custom-errors";

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    cart: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    cartItem: {
      findFirst: vi.fn(),
    },
  },
}));

vi.mock("../../auth/services/auth-services", () => ({
  findUserByIdService: vi.fn(),
}));

vi.mock("../../product/services/product-services", () => ({
  findProductVariantService: vi.fn(),
}));

const mockTx = {
  cartItem: { findFirst: vi.fn(), update: vi.fn(), create: vi.fn() },
  cart: { findUnique: vi.fn() },
};

describe("cart utils", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createCartService", () => {
    it("should create new cart on success", async () => {
      vi.mocked(prisma.cart.create).mockResolvedValue(mockCart);

      const res = await createCartService(mockCart.userId);

      expect(res).toBe(mockCart);
    });
  });

  describe("findItemInCart", () => {
    it("should return correct item on success", async () => {
      const item = mockCartItems[0];

      vi.mocked(prisma.$transaction).mockImplementation(mockTx);

      vi.mocked(mockTx.cartItem.findFirst).mockResolvedValue(item);

      const res = await findItemInCart(
        mockTx as any,
        item!.productVariantId,
        item!.cartId,
      );

      expect(res).toEqual(mockCartItems[0]);
    });
  });

  const mockCartItemId = mockCartItems[0]!.id;
  const mockUserId = mockUserData.id;

  describe("findCartItemWithOwnerCheck", () => {
    it("should throw error when cart item not found", async () => {
      vi.mocked(prisma.cartItem.findFirst).mockResolvedValue(null);

      await expect(
        findCartItemWithOwnerCheck(mockCartItemId, mockUserId),
      ).rejects.toThrow(new NotFoundError(CART_MESSAGES.ITEM_NOT_FOUND));
    });

    it("should return cart item on success ", async () => {
      vi.mocked(prisma.cartItem.findFirst).mockResolvedValue(mockCartItems[0]);

      const res = await findCartItemWithOwnerCheck(mockCartItemId, mockUserId);

      expect(res).toEqual(mockCartItems[0]);
    });
  });
});
