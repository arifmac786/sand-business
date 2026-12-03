import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  createCapitalSchema,
  createExpenseSchema
} from "../validators/expenseCapitalValidators.js";
import {
  createCapital,
  createExpenseRecord,
  listExpenseRecords
} from "../controllers/expenseCapitalController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createExpenseSchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(createExpenseRecord)
);
router.get(
  "/",
  requireBusiness(),
  asyncHandler(listExpenseRecords)
);

export default router;
