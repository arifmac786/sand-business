import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireBusiness } from "../middleware/businessContext.js";
import { validate } from "../middleware/validate.js";
import {
  createBusinessSchema,
  memberSchema,
  updateBusinessSchema,
  updateMemberSchema
} from "../validators/businessValidators.js";
import {
  create,
  createMember,
  get,
  list,
  listMembers,
  update,
  updateMemberRecord,
  removeMemberRecord,
  deactivate
} from "../controllers/businessController.js";

const router = Router();

router.use(authenticate);

router.post("/", validate(createBusinessSchema), asyncHandler(create));
router.get("/", asyncHandler(list));
router.get(
  "/:businessId",
  requireBusiness(),
  asyncHandler(get)
);
router.patch(
  "/:businessId",
  validate(updateBusinessSchema),
  requireBusiness(["owner", "admin"]),
  asyncHandler(update)
);
router.get(
  "/:businessId/members",
  requireBusiness(["owner", "admin", "accountant"]),
  asyncHandler(listMembers)
);
router.post(
  "/:businessId/members",
  validate(memberSchema),
  requireBusiness(["owner", "admin"]),
  asyncHandler(createMember)
);
router.patch(
  "/:businessId/members/:memberId",
  validate(updateMemberSchema),
  requireBusiness(["owner", "admin"]),
  asyncHandler(updateMemberRecord)
);
router.delete(
  "/:businessId/members/:memberId",
  requireBusiness(["owner", "admin"]),
  asyncHandler(removeMemberRecord)
);
router.delete(
  "/:businessId",
  requireBusiness(["owner"]),
  asyncHandler(deactivate)
);

export default router;
