import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addToCartController,
  deleteCartItemController,
  getCartController,
  syncCartController,
  updateCartItemQuantityController,
} from "./cart-controllers";
import {
  addToCartService,
  deleteCartItemService,
  findCartService,
  syncCartService,
  updateCartItemQuantityService,
} from "../services/cart-services";
import { mockCart, mockCartItems, mockUserData } from "../../../tests/mockData";
import { sendSuccess } from "../../../utils/response-utils";
import { CART_MESSAGES } from "../constants/cart-constants";

vi.mock("../services/cart-services", () => ({
  addToCartService: vi.fn(),
  syncCartService: vi.fn(),
  findCartService: vi.fn(),
  deleteCartItemService: vi.fn(),
  updateCartItemQuantityService: vi.fn(),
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

  it("should call next when an error occurred", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(addToCartService).mockRejectedValue(mockErr);

    await addToCartController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err.message).toBe("Something went wrong");
    expect(mockNext).toHaveBeenCalled;
  });

  it("should return status code 201 and cart on success", async () => {
    vi.mocked(addToCartService).mockResolvedValue(undefined);
    await addToCartController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith({
      res: mockRes,
      statusCode: 201,
      message: CART_MESSAGES.SUCCESS_ADD_ITEM_TO_CART,
    });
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

  it("should return cart and status code 200 on success", async () => {
    vi.mocked(syncCartService).mockResolvedValue(undefined);

    await syncCartController(mockReq, mockRes, mockNext);

    expect(syncCartService).toHaveBeenCalledWith(1, mockReq.body.cartItems);
    expect(syncCartService).toHaveBeenCalledTimes(1);
    expect(sendSuccess).toHaveBeenCalledWith(
      {res: mockRes,
      message: CART_MESSAGES.SUCCESS_SYNC_CART,}
    );
  });

  it("should call next when an error occurred", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(syncCartService).mockRejectedValue(mockErr);

    await syncCartController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err.message).toBe("Something went wrong");
    expect(mockNext).toHaveBeenCalled;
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

  it("should call next when an error occurred", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(findCartService).mockRejectedValue(mockErr);

    await getCartController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err.message).toBe("Something went wrong");
    expect(mockNext).toHaveBeenCalled;
  });

  it("should return status code 200 and cart data on success", async () => {
    vi.mocked(findCartService).mockResolvedValue(mockCart);

    await getCartController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(
      {res: mockRes,
      data: mockCart,
      message: CART_MESSAGES.SUCCESS_GET_CART,}
    );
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
      user: {
        id: mockUserData.id,
      },
    };
  });

  it("should call next when an error occurred", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(deleteCartItemService).mockRejectedValue(mockErr);

    await deleteCartItemController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err.message).toBe("Something went wrong");
    expect(mockNext).toHaveBeenCalled;
  });

  it("should return status code 200 and message on success", async () => {
    vi.mocked(deleteCartItemService).mockResolvedValue();

    await deleteCartItemController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(
     {res: mockRes,
      message: CART_MESSAGES.SUCCESS_DELETE_CART_ITEM,}
    );
  });
});

describe("updateCartItemQuantityController", () => {
  let mockReq: any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    mockReq = {
      params: {
        cartItemId: "1",
      },
      body: {
        quantity: 5,
      },
      user: {
        id: mockUserData.id,
      },
    };
  });

  it("should call next when an error occurred", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(updateCartItemQuantityService).mockRejectedValue(mockErr);

    await updateCartItemQuantityController(mockReq, mockRes, mockNext);

    const err = mockNext.mock.calls[0]?.[0];
    expect(err.message).toBe("Something went wrong");
    expect(mockNext).toHaveBeenCalledWith(mockErr);
  });

  it("should return status code 200 and message on success", async () => {
    vi.mocked(updateCartItemQuantityService).mockResolvedValue();

    await updateCartItemQuantityController(mockReq, mockRes, mockNext);

    expect(updateCartItemQuantityService).toHaveBeenCalledWith(
      mockUserData.id,
      1,
      5,
    );

    expect(sendSuccess).toHaveBeenCalledWith(
     { res: mockRes,
      message: CART_MESSAGES.SUCCESS_UPDATE_CART_ITEM_QUANTITY,}
    );
  });
});
