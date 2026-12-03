import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  createJournalSchema,
  reverseJournalSchema
} from "../validators/journalValidators.js";
import {
  create,
  list,
  reverse
} from "../controllers/journalController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createJournalSchema),
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(create)
);
router.get(
  "/",
  requireBusiness(),
  asyncHandler(list)
);
router.post(
  "/:journalId/reverse",
  validate(reverseJournalSchema),
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(reverse)
);

export default router;
