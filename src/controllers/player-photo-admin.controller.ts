import type { Request, Response } from "express";
import {
  createPlayerPhotoAuthorization,
  listPlayerPhotoAuthorizations,
  reviewPlayerPhotoAuthorization
} from "../repositories/player-photo-authorization.repository";
import {
  searchPlayerProfiles
} from "../repositories/player-profile.repository";

export async function searchAdminPlayerProfiles(
  req: Request,
  res: Response
): Promise<void> {
  const searchTerm = req.query.q;

  if (
    typeof searchTerm !== "string" ||
    !searchTerm.trim() ||
    searchTerm.trim().length > 100
  ) {
    res.status(400).json({
      message: "Indique um termo de pesquisa válido."
    });
    return;
  }

  try {
    const players = await searchPlayerProfiles(
      searchTerm.trim()
    );

    res.status(200).json({
      players,
      total: players.length
    });
  } catch (error) {
    console.error(
      "ADMIN_PLAYER_SEARCH_ERROR",
      error
    );

    res.status(503).json({
      message:
        "Não foi possível pesquisar os jogadores."
    });
  }
}
export async function registerPlayerPhotoAuthorization(
  req: Request,
  res: Response
): Promise<void> {
  const {
    fpfPlayerId,
    photoSource,
    photoSha256,
    evidenceReference,
    authorizedBy,
    authorizationScope,
    authorizationExpiresAt
  } = req.body ?? {};

  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0 ||
    typeof photoSource !== "string" ||
    typeof evidenceReference !== "string" ||
    typeof authorizedBy !== "string" ||
    typeof authorizationScope !== "string"
  ) {
    res.status(400).json({
      message: "Dados de autorização inválidos."
    });
    return;
  }
  if (
    photoSha256 != null &&
    (
      typeof photoSha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(photoSha256.trim())
    )
  ) {
    res.status(400).json({
      message: "Hash SHA-256 da fotografia inválido."
    });
    return;
  }
  let expiresAt: Date | null = null;

  if (authorizationExpiresAt != null) {
    if (
      typeof authorizationExpiresAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(
        authorizationExpiresAt
      )
    ) {
      res.status(400).json({
        message: "Data de validade inválida."
      });
      return;
    }

    expiresAt = new Date(
      `${authorizationExpiresAt}T00:00:00.000Z`
    );

    if (
      !Number.isFinite(expiresAt.getTime()) ||
      expiresAt.toISOString().slice(0, 10) !==
        authorizationExpiresAt
    ) {
      res.status(400).json({
        message: "Data de validade inválida."
      });
      return;
    }
  }

  try {
    const authorization =
      await createPlayerPhotoAuthorization({
        fpfPlayerId,
        photoSource,
        photoSha256: photoSha256?.trim() ?? null,
        evidenceReference,
        authorizedBy,
        authorizationScope,
        authorizationExpiresAt: expiresAt
      });

    res.status(201).json({
      message: "Autorização registada como pendente.",
      authorization
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (
        error.message === "INVALID_PLAYER_ID" ||
        error.message === "INVALID_AUTHORIZATION_DATA" ||
        error.message === "INVALID_EXPIRATION_DATE" ||
        error.message === "INVALID_PHOTO_SHA256"
      )
    ) {
      res.status(400).json({
        message: "Dados de autorização inválidos."
      });
      return;
    }

    console.error(
      "ADMIN_PLAYER_PHOTO_AUTHORIZATION_ERROR",
      error
    );

    res.status(503).json({
      message: "Não foi possível registar a autorização."
    });
  }
}
export async function getPlayerPhotoAuthorizationHistory(
  req: Request,
  res: Response
): Promise<void> {
  const fpfPlayerId = Number(req.params.fpfPlayerId);

  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0
  ) {
    res.status(400).json({
      message: "Identificador FPF inválido."
    });
    return;
  }

  try {
    const authorizations =
      await listPlayerPhotoAuthorizations(fpfPlayerId);

    res.status(200).json({
      fpfPlayerId,
      authorizations,
      total: authorizations.length
    });
  } catch (error) {
    console.error(
      "ADMIN_PLAYER_PHOTO_HISTORY_ERROR",
      error
    );

    res.status(503).json({
      message:
        "Não foi possível consultar o histórico de autorizações."
    });
  }
}
export async function reviewPlayerPhotoAuthorizationAdmin(
  req: Request,
  res: Response
): Promise<void> {
  const authorizationId = Number(
    req.params.authorizationId
  );

  const { decision } = req.body ?? {};
  const reviewedBy = res.locals.mainAdminUsername;

  if (
    !Number.isSafeInteger(authorizationId) ||
    authorizationId <= 0 ||
    (decision !== "approved" && decision !== "rejected")
  ) {
    res.status(400).json({
      message: "Dados de decisao invalidos."
    });
    return;
  }

  if (
    typeof reviewedBy !== "string" ||
    !reviewedBy.trim()
  ) {
    res.status(403).json({
      message: "Administrador nao identificado."
    });
    return;
  }

  try {
    const reviewed =
      await reviewPlayerPhotoAuthorization({
        authorizationId,
        decision,
        reviewedBy
      });

    if (!reviewed) {
      res.status(409).json({
        message:
          "Autorizacao inexistente, ja decidida ou sem requisitos."
      });
      return;
    }

    res.status(200).json({
      message: "Decisao registada com sucesso.",
      authorizationId,
      decision
    });
  } catch (error) {
    console.error(
      "PLAYER_PHOTO_REVIEW_ERROR",
      error
    );

    res.status(503).json({
      message: "Nao foi possivel registar a decisao."
    });
  }
}