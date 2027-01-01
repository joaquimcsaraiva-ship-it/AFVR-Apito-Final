import type {
  Request,
  Response
} from "express";

import {
  getPlayerProfileByFpfId
} from "../repositories/player-profile.repository";

export async function getPublicPlayerProfile(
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
    const profile = await getPlayerProfileByFpfId(
      fpfPlayerId
    );

    if (!profile) {
      res.status(404).json({
        message: "Perfil do jogador não encontrado."
      });
      return;
    }

    res.status(200).json(profile);

  } catch (error) {
    console.error(
      "PLAYER_PROFILE_ERROR",
      error
    );

    res.status(503).json({
      message:
        "Não foi possível consultar o perfil do jogador."
    });
  }
}