import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { list } from "../controllers/auditController.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  requireBusiness(["owner", "admin"]),
  asyncHandler(list)
);

export default router;
