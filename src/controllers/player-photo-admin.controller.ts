import type { Request, Response } from "express";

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