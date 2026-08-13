import type {
  Request,
  Response,
  NextFunction,
} from "express-serve-static-core";
import { BadRequestError } from "../../../errors/custom-errors";
import { sendSuccess } from "../../../utils/response-utils";
import {
  findProductService,
  findRelatedProductsService,
  searchProductsService,
} from "../services/product-services";
import { PRODUCT_MESSAGES } from "../constant/product-constants";

export const findProductController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const numericId = Number(id);

    if (isNaN(numericId)) {
      throw new BadRequestError(PRODUCT_MESSAGES.INVALID_PRODUCT_ID);
    }

    const product = await findProductService(numericId);

    const relatedProducts = await findRelatedProductsService(product.id);

    sendSuccess({
      res,
      data: { ...product, relatedProducts },
      message: PRODUCT_MESSAGES.SUCCESS_GET_PRODUCT,
    });
  } catch (error) {
    next(error);
  }
};

export const searchProductsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const rawQuery = req.query.q;

    const query = typeof rawQuery === "string" ? rawQuery.trim() : "";

    if (!query) {
      return sendSuccess({
        res,
        data: [],
        message: PRODUCT_MESSAGES.SUCCESS_SEARCH_NO_QUERY,
      });
    }

    const products = await searchProductsService(query);

    sendSuccess({
      res,
      data: products,
      message: PRODUCT_MESSAGES.SUCCESS_SEARCH,
    });
  } catch (error) {
    next(error);
  }
};
