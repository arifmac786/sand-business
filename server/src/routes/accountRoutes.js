import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  createAccountSchema,
  updateAccountSchema
} from "../validators/accountValidators.js";
import {
  create,
  list,
  seed,
  update
} from "../controllers/accountController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/seed",
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(seed)
);
router.get(
  "/",
  requireBusiness(),
  asyncHandler(list)
);
router.post(
  "/",
  validate(createAccountSchema),
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(create)
);
router.patch(
  "/:accountId",
  validate(updateAccountSchema),
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(update)
);

export default router;
