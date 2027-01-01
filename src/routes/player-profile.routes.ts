import { Router } from "express";

import {
  getPublicPlayerProfile,
  getPublicTeamPlayers
} from "../controllers/player-profile.controller";

const router = Router();
router.get(
  "/by-team",
  getPublicTeamPlayers
);

router.get(
  "/:fpfPlayerId",
  getPublicPlayerProfile
);

export default router;