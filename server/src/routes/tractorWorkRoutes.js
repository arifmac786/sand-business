import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import { createTractorWorkSchema } from "../validators/tractorWorkValidators.js";
import { create, list } from "../controllers/tractorWorkController.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  requireBusiness(),
  asyncHandler(list)
);
router.post(
  "/",
  validate(createTractorWorkSchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(create)
);

export default router;
