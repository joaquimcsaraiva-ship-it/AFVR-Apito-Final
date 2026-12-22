import type { Request, Response } from "express";

import {
  listByCompetition
} from "../repositories/result.repository";

import {
  calculateTeamStatistics,
  calculateHomeAwayStatistics,
  calculateRecentForm
} from "../services/team-statistics.service";

export async function getTeamStatistics(
  req: Request,
  res: Response
): Promise<void> {
  const competitionId =
    Number(req.query.competitionId);

  const teamName =
    typeof req.query.teamName === "string"
      ? req.query.teamName.trim()
      : "";

  if (
    !Number.isSafeInteger(competitionId) ||
    competitionId <= 0 ||
    !teamName
  ) {
    res.status(400).json({
      error:
        "Indique uma competicao valida e o nome da equipa."
    });
    return;
  }

  try {
    const matches =
      await listByCompetition(competitionId);

    const general =
      calculateTeamStatistics(matches, teamName);

    const homeAway =
      calculateHomeAwayStatistics(matches, teamName);

    const recentForm =
      calculateRecentForm(matches, teamName);

    res.json({
      competitionId,
      teamName,
      general,
      homeAway,
      recentForm
    });
  } catch (error) {
    console.error(
      "TEAM_STATISTICS_ERROR",
      error
    );

    res.status(500).json({
      error:
        "Nao foi possivel obter as estatisticas da equipa."
    });
  }
}