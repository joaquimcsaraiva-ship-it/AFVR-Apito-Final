import { Router } from "express";

import {
  getTeamStatistics
} from "../controllers/statistics.controller";

const router = Router();

router.get(
  "/teams",
  getTeamStatistics
);

export default router;