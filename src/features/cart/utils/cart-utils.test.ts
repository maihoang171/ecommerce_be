import { beforeEach } from "node:test";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "../../../lib/prisma";
import {
  mockCart,
  mockCartItems,
} from "../../../tests/mockData";
import {
  createCartService,
  findCartService,
  findItemInCart,
} from "../utils/cart-utils";

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    cart: {
      findFirst: vi.fn(),
      create: vi.fn(),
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

  describe("findCartService", () => {
    it("should return correct cart on success", async () => {
      vi.mocked(prisma.cart.findFirst).mockResolvedValue(mockCart);

      const res = await findCartService(mockCart.userId);

      expect(res).toBe(mockCart);
    });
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
});
