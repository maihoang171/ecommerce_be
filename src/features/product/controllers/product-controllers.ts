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

    sendSuccess(res, 200, { ...product, relatedProducts });
  } catch (error) {
    next(error);
  }
};
