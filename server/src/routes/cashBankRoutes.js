import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import { cashBankTransferSchema } from "../validators/cashBankValidators.js";
import {
  bankBook,
  cashBook,
  transfer
} from "../controllers/cashBankController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/transfers",
  validate(cashBankTransferSchema),
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(transfer)
);
router.get(
  "/cash-book",
  requireBusiness(),
  asyncHandler(cashBook)
);
router.get(
  "/bank-book",
  requireBusiness(),
  asyncHandler(bankBook)
);

export default router;
