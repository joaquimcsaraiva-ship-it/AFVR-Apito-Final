import type {
  Request,
  Response
} from "express";

import {
  getPlayerProfileByFpfId,
  listPlayerMatchAppearances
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

    const appearances = await listPlayerMatchAppearances(
  fpfPlayerId
);

const stats = {
  appearances: appearances.length,
  starts: appearances.filter(
    match => match.role === "starter"
  ).length,
  substitutions: appearances.filter(
    match => match.role === "substitute"
  ).length
};
const competitionsMap = new Map<
  number,
  {
    competitionId: number;
    competitionName: string;
    appearances: number;
    starts: number;
    substitutes: number;
  }
>();

for (const match of appearances) {
  const existing = competitionsMap.get(match.competitionId);

  const competition = existing ?? {
    competitionId: match.competitionId,
    competitionName: match.competitionName,
    appearances: 0,
    starts: 0,
    substitutes: 0
  };

  competition.appearances += 1;

  if (match.role === "starter") {
    competition.starts += 1;
  } else if (match.role === "substitute") {
    competition.substitutes += 1;
  }

  competitionsMap.set(match.competitionId, competition);
}

const competitions = [...competitionsMap.values()];
res.status(200).json({
  ...profile,
  stats,
  competitions,
  appearances
});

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