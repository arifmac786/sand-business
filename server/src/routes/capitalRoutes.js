import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import { createCapitalSchema } from "../validators/expenseCapitalValidators.js";
import { createCapital } from "../controllers/expenseCapitalController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createCapitalSchema),
  requireBusiness(["owner"]),
  asyncHandler(createCapital)
);

export default router;
