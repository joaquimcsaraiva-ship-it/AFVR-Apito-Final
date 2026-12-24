import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  getPendingUsers,
  approveUser,
  rejectUser
} from "../controllers/app-user-admin.controller";

const router = Router();

router.use(requireMainAdmin);

router.get("/pending", getPendingUsers);
router.post("/:id/approve", approveUser);
router.post("/:id/reject", rejectUser);

export default router;
