import express from "express";
import {
  findProductController,
  searchProductsController,
} from "../features/product/controllers/product-controllers";

const productRouter = express.Router();

productRouter.get("/search", searchProductsController);
productRouter.get("/:id", findProductController);

export default productRouter;
