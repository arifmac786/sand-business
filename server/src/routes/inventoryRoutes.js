import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  seedUnitsSchema,
  stockAdjustmentSchema
} from "../validators/inventoryValidators.js";
import {
  adjustment,
  listUnits,
  lots,
  report,
  seedUnits
} from "../controllers/inventoryController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/units/seed",
  validate(seedUnitsSchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(seedUnits)
);
router.get(
  "/units",
  requireBusiness(),
  asyncHandler(listUnits)
);
router.post(
  "/adjustments",
  validate(stockAdjustmentSchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(adjustment)
);
router.get(
  "/report",
  requireBusiness(),
  asyncHandler(report)
);
router.get(
  "/lots",
  requireBusiness(),
  asyncHandler(lots)
);

export default router;
