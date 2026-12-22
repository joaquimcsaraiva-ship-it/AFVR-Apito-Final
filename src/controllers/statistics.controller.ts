import type { Request, Response } from "express";

import {
  listByCompetition
} from "../repositories/result.repository";

import {
  calculateTeamStatistics,
  calculateHomeAwayStatistics,
  calculateRecentForm
} from "../services/team-statistics.service";

import {
  compareTeams
} from "../services/team-comparison.service";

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
export async function getTeamComparison(
  req: Request,
  res: Response
): Promise<void> {
  const competitionId =
    Number(req.query.competitionId);

  const teamA =
    typeof req.query.teamA === "string"
      ? req.query.teamA.trim()
      : "";

  const teamB =
    typeof req.query.teamB === "string"
      ? req.query.teamB.trim()
      : "";

  if (
    !Number.isSafeInteger(competitionId) ||
    competitionId <= 0 ||
    !teamA ||
    !teamB ||
    teamA === teamB
  ) {
    res.status(400).json({
      error: "Indique uma competição válida e duas equipas diferentes."
    });
    return;
  }

  try {
    const matches =
      await listByCompetition(competitionId);

    const comparison =
      compareTeams(
        matches,
        competitionId,
        teamA,
        teamB
      );

    res.json(comparison);
  } catch (error) {
    console.error(
      "TEAM_COMPARISON_ERROR",
      error
    );

    res.status(500).json({
      error: "Não foi possível comparar as equipas."
    });
  }
}