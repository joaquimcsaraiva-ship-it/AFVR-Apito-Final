import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  getPendingUsers,
  approveUser
} from "../controllers/app-user-admin.controller";

const router = Router();

router.use(requireMainAdmin);

router.get("/pending", getPendingUsers);
router.post("/:id/approve", approveUser);

export default router;
