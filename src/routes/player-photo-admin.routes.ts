import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  searchAdminPlayerProfiles,
  registerPlayerPhotoAuthorization,
  getPlayerPhotoAuthorizationHistory,
  reviewPlayerPhotoAuthorizationAdmin
} from "../controllers/player-photo-admin.controller";

const router = Router();

// Proteger todas as rotas administrativas
router.use(requireMainAdmin);

// Pesquisa de jogadores por nome ou ID FPF
router.get(
  "/search",
  searchAdminPlayerProfiles
);
// Registar autorização fotográfica pendente
router.post(
  "/authorizations",
  registerPlayerPhotoAuthorization
);
// Consultar histórico de autorizações de um jogador
router.get(
  "/authorizations/:fpfPlayerId",
  getPlayerPhotoAuthorizationHistory
);
// Aprovar ou rejeitar uma autorização fotográfica pendente
router.patch(
  "/authorizations/:authorizationId/review",
  reviewPlayerPhotoAuthorizationAdmin
);
export default router;