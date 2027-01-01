import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  searchAdminPlayerProfiles
} from "../controllers/player-photo-admin.controller";

const router = Router();

// Proteger todas as rotas administrativas
router.use(requireMainAdmin);

// Pesquisa de jogadores por nome ou ID FPF
router.get(
  "/search",
  searchAdminPlayerProfiles
);

export default router;