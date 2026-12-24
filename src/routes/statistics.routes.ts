import { Router } from "express";

import {
  getTeamStatistics,
  getTeamComparison,
  getPlayerRankings
} from "../controllers/statistics.controller";
import {
  requireStatisticsAccess
} from "../middleware/require-statistics-access";

const router = Router();

router.get(
  "/teams",
  requireStatisticsAccess,
  getTeamStatistics
);

router.get(
  "/compare",
  requireStatisticsAccess,
  getTeamComparison
);

router.get(
  "/players",
  requireStatisticsAccess,
  getPlayerRankings
);

export default router;