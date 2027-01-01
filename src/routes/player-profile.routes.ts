import { Router } from "express";

import {
  getPublicPlayerProfile
} from "../controllers/player-profile.controller";

const router = Router();

router.get(
  "/:fpfPlayerId",
  getPublicPlayerProfile
);

export default router;