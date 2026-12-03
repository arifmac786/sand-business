import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import { createSaleSchema } from "../validators/saleValidators.js";
import { create, list } from "../controllers/saleController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createSaleSchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(create)
);
router.get(
  "/",
  requireBusiness(),
  asyncHandler(list)
);

export default router;
