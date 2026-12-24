import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  getPendingUsers
} from "../controllers/app-user-admin.controller";

const router = Router();

router.use(requireMainAdmin);

router.get("/pending", getPendingUsers);

export default router;
