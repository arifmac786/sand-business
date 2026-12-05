import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  dateRangeSchema,
  generalLedgerSchema,
  openingBalanceSchema
} from "../validators/reportValidators.js";
import {
  generalLedger,
  openingBalances,
  trialBalance,
  profitAndLoss,
  balanceSheet,
  dayBook,
  dashboard,
  dashboardCsv
} from "../controllers/reportController.js";

const router = Router();

router.use(authenticate);

router.get(
  "/trial-balance",
  validate(dateRangeSchema),
  requireBusiness(),
  asyncHandler(trialBalance)
);
router.get(
  "/general-ledger/:accountId",
  validate(generalLedgerSchema),
  requireBusiness(),
  asyncHandler(generalLedger)
);
router.post(
  "/opening-balances",
  validate(openingBalanceSchema),
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(openingBalances)
);
router.get(
  "/profit-and-loss",
  validate(dateRangeSchema),
  requireBusiness(),
  asyncHandler(profitAndLoss)
);
router.get(
  "/balance-sheet",
  validate(dateRangeSchema),
  requireBusiness(),
  asyncHandler(balanceSheet)
);
router.get(
  "/day-book",
  validate(dateRangeSchema),
  requireBusiness(),
  asyncHandler(dayBook)
);
router.get(
  "/dashboard",
  validate(dateRangeSchema),
  requireBusiness(),
  asyncHandler(dashboard)
);
router.get(
  "/dashboard/export.csv",
  validate(dateRangeSchema),
  requireBusiness(),
  asyncHandler(dashboardCsv)
);

export default router;
