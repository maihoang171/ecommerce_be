import type {
  Response,
  Request,
  NextFunction,
} from "express-serve-static-core";
import {
  findCategoryListService,
  findProductListByCategorySlugService,
} from "../services/category-services";
import { sendSuccess } from "../../../utils/response-utils";
import { BadRequestError } from "../../../errors/custom-errors";
import { CATEGORY_MESSAGE } from "../constant/category";

export const findCategoryListController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parentCategories = await findCategoryListService();

    sendSuccess({
      res,
      data: parentCategories,
      message: CATEGORY_MESSAGE.SUCCESS_GET_CATEGORY_LIST,
    });
  } catch (error) {
    next(error);
  }
};

export const findProductListByCategorySlugController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { parentSlug, childSlug } = req.params;

    const targetSlug = childSlug || parentSlug;

    if (!targetSlug) {
      throw new BadRequestError("Missing category slug.");
    }

    const productList = await findProductListByCategorySlugService(
      targetSlug as string,
    );
    
    sendSuccess({
      res,
      data: productList,
      message: CATEGORY_MESSAGE.SUCCESS_GET_CATEGORY_LIST,
    });
  } catch (error) {
    next(error);
  }
};
