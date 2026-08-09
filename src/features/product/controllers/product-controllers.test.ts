import { describe, it, vi, expect, beforeEach, afterEach } from "vitest";
import { BadRequestError } from "../../../errors/custom-errors";
import {
  findProductController,
  searchProductsController,
} from "./product-controllers";
import {
  findProductService,
  findRelatedProductsService,
  searchProductsService,
} from "../services/product-services";
import { sendSuccess } from "../../../utils/response-utils";
import { mockProductList } from "../../../tests/mockData";

vi.mock("../services/product-services", () => ({
  findProductService: vi.fn(),
  findRelatedProductsService: vi.fn(),
  searchProductsService: vi.fn(),
}));

vi.mock("../../../utils/response-utils", () => ({
  sendSuccess: vi.fn(),
}));

describe("findProductController", () => {
  let mockReq: any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    mockReq = {
      params: {
        id: 1,
      },
    };
  });

  it("should call next with bad request error if id is not a number", async () => {
    mockReq = {
      ...mockReq,
      params: {
        id: "string",
      },
    };

    await findProductController(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalledWith(expect.any(BadRequestError));
  });

  it("should call next if errors occurs", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(findProductService).mockRejectedValue(mockErr);

    await findProductController(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalledWith(mockErr);
  });

  it("should return status code 200 and product with related products on success", async () => {
    const mockProduct = mockProductList[0];
    const relatedProducts = mockProductList;

    vi.mocked(findProductService).mockResolvedValue(mockProduct);
    vi.mocked(findRelatedProductsService).mockResolvedValue(relatedProducts);
    await findProductController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 200, {
      ...mockProduct,
      relatedProducts,
    });
    expect(mockNext).not.toHaveBeenCalled();
  });
});

describe("searchProductsController", () => {
  let mockReq: any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    mockReq = { query: { q: "shirt" } };
  });

  it("should return empty data array if query is empty", async () => {
    mockReq.query.q = "";

    await searchProductsController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 200, []);
  });

  it("should return empty data array if query contains only spaces", async () => {
    mockReq.query.q = "   ";

    await searchProductsController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 200, []);
    expect(searchProductsService).not.toHaveBeenCalled();
  });

  it("should fallback to empty string when query is not a string", async () => {
    mockReq.query.q = 123;

    await searchProductsController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 200, []);
    expect(searchProductsService).not.toHaveBeenCalled();
  });

  it("should return products on success", async () => {
    vi.mocked(searchProductsService).mockResolvedValue(mockProductList);

    await searchProductsController(mockReq, mockRes, mockNext);

    expect(sendSuccess).toHaveBeenCalledWith(mockRes, 200, mockProductList);
  });

  it("should call next when an error occurred", async () => {
    const mockErr = new Error("Something went wrong");

    vi.mocked(searchProductsService).mockRejectedValue(mockErr);

    await searchProductsController(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });
});
