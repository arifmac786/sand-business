import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  createPartySchema,
  partyLedgerSchema,
  updatePartySchema
} from "../validators/partyValidators.js";
import {
  create,
  get,
  ledger,
  list,
  outstanding,
  update
} from "../controllers/partyController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createPartySchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(create)
);
router.get(
  "/",
  requireBusiness(),
  asyncHandler(list)
);
router.get(
  "/outstanding",
  requireBusiness(),
  asyncHandler(outstanding)
);
router.get(
  "/:partyId",
  requireBusiness(),
  asyncHandler(get)
);
router.patch(
  "/:partyId",
  validate(updatePartySchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(update)
);
router.get(
  "/:partyId/ledger",
  validate(partyLedgerSchema),
  requireBusiness(),
  asyncHandler(ledger)
);

export default router;
