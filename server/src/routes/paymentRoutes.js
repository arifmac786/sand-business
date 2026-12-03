import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import { createPaymentSchema } from "../validators/paymentValidators.js";
import { create, list } from "../controllers/paymentController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createPaymentSchema),
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(create)
);
router.get(
  "/",
  requireBusiness(),
  asyncHandler(list)
);

export default router;
