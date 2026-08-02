import express from "express"
import { findProductController } from "../features/product/controllers/product-controllers"

const productRouter = express.Router()

productRouter.get("/:id", findProductController)

export default productRouter