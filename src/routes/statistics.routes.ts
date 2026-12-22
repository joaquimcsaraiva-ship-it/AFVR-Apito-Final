import { Router } from "express";

import {
  getTeamStatistics,
  getTeamComparison,
  getPlayerRankings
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

router.get(
  "/players",
  getPlayerRankings
);

export default router;