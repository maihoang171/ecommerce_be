import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { z } from "zod/v3";
import { validate } from "./validate"; // Adjust path to your validate middleware

describe("validate middleware", () => {
  const mockReq = {
      body: {},
      params: {},
      query: {},
    } as any;
  const mockRes = {} as any;
  const mockNext = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should pass validation and call next() with coerced/sanitized data on success", async () => {
    const testSchema = z.object({
      body: z.object({
        productId: z.coerce.number().positive(),
        name: z.string().trim(),
      }),
      params: z.object({
        cartItemId: z.coerce.number(),
      }),
    });

    mockReq.body = { productId: "123", name: "  T-Shirt  " };
    mockReq.params = { cartItemId: "456" };

    const middleware = validate(testSchema);
    await middleware(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalled(); 

    expect(mockReq.body).toEqual({ productId: 123, name: "T-Shirt" });
    expect(mockReq.params).toEqual({ cartItemId: 456 });
  });

  it("should call next(error) when validation fails", async () => {
    const testSchema = z.object({
      body: z.object({
        quantity: z.number().positive("Quantity must be positive"),
      }),
    });

    mockReq.body = { quantity: -5 };

    const middleware = validate(testSchema);
    await middleware(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);

    const errorArg = vi.mocked(mockNext).mock.calls[0]![0];
    expect(errorArg).toBeInstanceOf(z.ZodError);
  });

  it("should pass missing required fields to next(error)", async () => {
    const testSchema = z.object({
      body: z.object({
        color: z.string({ required_error: "Color is required" }),
      }),
    });

    mockReq.body = {};

    const middleware = validate(testSchema);
    await middleware(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalledTimes(1);

    const errorArg = vi.mocked(mockNext).mock
      .calls[0]![0] as unknown as z.ZodError;
    expect(errorArg.errors?.[0]?.message).toBe("Color is required");
  });
});
