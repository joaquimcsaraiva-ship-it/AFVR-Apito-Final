import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  getPendingUsers,
  approveUser,
  rejectUser,
  suspendUser,
  getUserStats,
  getRegisteredUsers

} from "../controllers/app-user-admin.controller";
const router = Router();

router.use(requireMainAdmin);
router.get("/session", (_req, res) => {
  res.json({ isMainAdmin: true });
});

router.get("/pending", getPendingUsers);
router.get("/stats", getUserStats);
router.get("/registered", getRegisteredUsers);
router.post("/:id/approve", approveUser);
router.post("/:id/reject", rejectUser);
router.post("/:id/suspend", suspendUser);

export default router;
