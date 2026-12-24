import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  getPendingUsers,
  approveUser,
  rejectUser,
  suspendUser
} from "../controllers/app-user-admin.controller";

const router = Router();

router.use(requireMainAdmin);

router.get("/pending", getPendingUsers);
router.post("/:id/approve", approveUser);
router.post("/:id/reject", rejectUser);
router.post("/:id/suspend", suspendUser);

export default router;
