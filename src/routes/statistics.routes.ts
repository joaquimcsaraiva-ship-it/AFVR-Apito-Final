import { Router } from "express";

import {
  getTeamStatistics,
  getTeamComparison,
  getPlayerRankings
} from "../controllers/statistics.controller";
import {
  requireStatisticsAccess
} from "../middleware/require-statistics-access";
import {
  getClubNews
} from "../controllers/club-news.controller";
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
router.get(
  "/club-news",
  requireStatisticsAccess,
  getClubNews
);
export default router;