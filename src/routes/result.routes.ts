import { Router } from "express";

import * as controller from "../controllers/result.controller";
import { requireAdmin } from "../middleware/require-admin";
import { syncClubResults }
from "../services/club-sync.service";
const router = Router();
router.get(
  "/conflicts",
  requireAdmin,
  controller.getConflicts
);
router.get(
  "/conflicts/:matchId",
  requireAdmin,
  controller.getConflictDetails
);
router.get(
  "/dashboard",
  controller.getDashboard
);

router.get(
  "/sync-status",
  controller.getPublicSyncStatus
);
router.get(
  "/:matchId/details",
  controller.getPublicMatchDetails
);
router.get(
  "/search",
  controller.search
);
router.get("/", controller.getByCompetition);
router.get(
  "/:matchId",
  controller.getById
);
router.get("/standings", controller.getStandings);

router.get("/fpf/competitions", controller.getFpfCompetitions);

router.post("/fpf/sync", requireAdmin, controller.syncFpf);
router.post("/afvr/sync", requireAdmin, controller.syncAfvr);

router.get("/fpf/sync-all/status", requireAdmin, controller.getFpfBulkSyncStatus);
router.get(
  "/fpf/sync-history",
  requireAdmin,
  controller.getFpfSyncHistory
);
router.post("/fpf/sync-all", requireAdmin, controller.startFpfBulkSync);

router.post("/manual", requireAdmin, controller.saveManual);

router.post(
  "/external-source",
  requireAdmin,
  controller.saveExternalSource
);

router.post("/upload", requireAdmin, controller.uploadManual);
router.post(
  "/clubs/sync",
  requireAdmin,
  async (_req, res) => {
    const result = await syncClubResults();
    res.json(result);
  }
);
export default router;
