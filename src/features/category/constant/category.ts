import { CategoryType } from "@prisma/client";

export const CategorySizes: Record<CategoryType, string[]> = {
  TOP: ["S", "M", "L", "XL", "XXL"],
  BOTTOM: ["28", "29", "30", "31", "32"],
};

export const CATEGORY_MESSAGE = {
  SUCCESS_GET_CATEGORY_LIST: "Category list fetched successfully.",
};