import { z } from "zod/v3";

export const addToCartSchema = z.object({
  body: z.object({
    productId: z.coerce
      .number({ message: "Product id must be a number" })
      .positive({ message: "Invalid product id" }),
    color: z.string().trim().min(1, "Color is required"),
    size: z.string().trim().min(1, "Size is required"),
    quantity: z.coerce
      .number({ message: "Quantity must be a number" })
      .int({ message: "Quantity must be an integer" })
      .positive({ message: "Quantity must be greater than 0" }),
  }),
});

export const syncCartSchema = z.object({
  body: z.object({
    cartItems: z.array(
      z.object({
        productId: z.coerce
          .number({ message: "Product id must be a number" })
          .positive({ message: "Invalid product id" }),
        color: z.string().trim().min(1, "Color is required"),
        size: z.string().trim().min(1, "Size is required"),
        quantity: z.coerce
          .number({ message: "Quantity must be a number" })
          .int({ message: "Quantity must be an integer" })
          .positive({ message: "Quantity must be at least 1" }),
      }),
    ),
  }),
});

export const deleteCartItemSchema = z.object({
  params: z.object({
    cartItemId: z.coerce
      .number({ message: "Cart item id must be a number" })
      .positive({ message: "Invalid cart item id" }),
  }),
});

export const updateCartItemQuantitySchema = z.object({
  params: z.object({
    cartItemId: z.coerce
      .number({ message: "Cart item id must be a number" })
      .positive({ message: "Invalid cart item id" }),
  }),
  body: z.object({
    quantity: z.coerce
      .number({ message: "Quantity must be a number" })
      .int({ message: "Quantity must be an integer" })
      .positive({ message: "Quantity must be greater than 0" }),
  }),
});
