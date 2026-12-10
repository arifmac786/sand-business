import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  createPurchaseSchema,
  updatePurchaseInvoiceNumberSchema
} from "../validators/purchaseValidators.js";
import {
  create,
  list,
  updateInvoiceNumber
} from "../controllers/purchaseController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  validate(createPurchaseSchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(create)
);
router.get(
  "/",
  requireBusiness(),
  asyncHandler(list)
);
router.patch(
  "/:purchaseId/invoice-number",
  validate(updatePurchaseInvoiceNumberSchema),
  requireBusiness(["owner", "admin", "accountant", "manager"]),
  asyncHandler(updateInvoiceNumber)
);

export default router;
