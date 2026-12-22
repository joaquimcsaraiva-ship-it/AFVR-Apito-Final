import { Router } from "express";

import {
  getTeamStatistics,
  getTeamComparison
} from "../controllers/statistics.controller";

const router = Router();

router.get(
  "/teams",
  getTeamStatistics
);

router.get(
  "/compare",
  getTeamComparison
);

export default router;