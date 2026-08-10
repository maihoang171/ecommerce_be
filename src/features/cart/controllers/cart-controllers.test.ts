import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addToCartController,
  deleteCartItemController,
  getCartController,
  syncCartController,
} from "./cart-controllers";
import { BadRequestError } from "../../../errors/custom-errors";
import {
  addToCartService,
  deleteCartItemService,
  findCartService,
  syncCartService,
} from "../services/cart-services";
import { mockCart, mockCartItems } from "../../../tests/mockData";
import { sendSuccess } from "../../../utils/response-utils";
import { AUTH_MESSAGES } from "../../auth/constants/auth-constants";
import { PRODUCT_MESSAGES } from "../../product/constant/product-constants";
import { CART_MESSAGES } from "../constants/cart-constants";

vi.mock("../services/cart-services", () => ({
  addToCartService: vi.fn(),
  syncCartService: vi.fn(),
  findCartService: vi.fn(),
  deleteCartItemService: vi.fn(),
}));

vi.mock("../../../utils/response-utils", () => ({
  sendSuccess: vi.fn(),
}));

describe("addToCartController", () => {
  let mockReq: any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    mockReq = {
      user: {
        id: 1,
      },
      body: {
        productId: 1,
        color: "Red",
        size: "S",
        quantity: 1,
      },
    } as any;
  });

  it("should throw error when user id is not a number", async () => {
    mockReq.user.id = "abc";

    await addToCartController(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
    const err = mockNext.mock.calls[0]?.[0];
    expect(err).instanceOf(BadRequestError);
    expect(err.message).toBe(AUTH_MESSAGES.INVALID_USER_ID);
  });

  it("should throw error when product id is not a number", async () => {
    mockReq.body.productId = "abc";

    await addToCartController(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);
    const err = mockNext.mock.calls[0]?.[0];
    expect(err).instanceOf(BadRequestError);
    expect(err.message).toBe(PRODUCT_MESSAGES.INVALID_PRODUCT_ID);
  });

  it("should throw error when quantity is lower or equal 0", async () => {
    mockReq.body.quantity = -1;

    await addToCartController(mockReq, mockRes, mockNext);
    expect(mockNext).toHaveBeenCalledTimes(1);
    const err = mockNext.mock.calls[0]?.[0];
    expect(err).instanceOf(BadRequestError);
    expect(err.message).toBe(PRODUCT_MESSAGES.INVALID_QUANTITY);
  });

  it("should call next when an error occurred", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(addToCartService).mockRejectedValue(mockErr);

    await addToCartController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err.message).toBe("Something went wrong");
    expect(mockNext).toHaveBeenCalled;
  });

  it("should return status code 201 and cart on success", async () => {
    vi.mocked(addToCartService).mockResolvedValue(mockCart);
    await addToCartController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 201, mockCart);
  });
});

describe("syncCartController", () => {
  let mockReq: any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    mockReq = {
      user: {
        id: 1,
      },
      body: {
        cartItems: mockCartItems,
      },
    };
  });

  it("should throw error when user id is not a number", async () => {
    mockReq.user.id = "abc";

    await syncCartController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err).instanceOf(BadRequestError);
    expect(err.message).toBe(AUTH_MESSAGES.INVALID_USER_ID);
    expect(mockNext).toHaveBeenCalled();
  });

  it("should throw error when cart items format is null", async () => {
    mockReq.body.cartItems = null;

    await syncCartController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err).instanceOf(BadRequestError);
    expect(err.message).toBe(CART_MESSAGES.INVALID_CART_ITEMS);
    expect(mockNext).toHaveBeenCalled();
  });

  it("should return cart and status code 200 on success", async () => {
    vi.mocked(syncCartService).mockResolvedValue(mockCart);

    await syncCartController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 200, mockCart);
  });
});

describe("getCartController", () => {
  let mockReq: any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    mockReq = {
      user: {
        id: "1",
      },
    };
  });
  it("should throw error when user id is not a number", async () => {
    mockReq.user.id = "abc";
    await getCartController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]![0];
    expect(mockNext).toHaveBeenCalled();
    expect(err.message).toBe(AUTH_MESSAGES.INVALID_USER_ID);
  });

  it("should return status code 200 and cart data on success", async () => {
    vi.mocked(findCartService).mockResolvedValue(mockCart);

    await getCartController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 200, mockCart);
  });
});

describe("deleteCartController", () => {
  let mockReq: any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    mockReq = {
      params: {
        cartItemId: 1,
      },
    };
  });

  it("should throw error when cart item id is not a number", () => {
    mockReq.params.cartItemId = "abc";

    deleteCartItemController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]![0];

    expect(mockNext).toHaveBeenCalled();
    expect(err.message).toBe(CART_MESSAGES.INVALID_CART_ITEM_ID);
  });

  it("should return status code 200 and message on success", async () => {
    vi.mocked(deleteCartItemService).mockResolvedValue(mockCartItems[0]);

    await deleteCartItemController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(
      mockRes,
      200,
      null,
      CART_MESSAGES.SUCCESS_DELETE_CART_ITEM,
    );
  });
});
