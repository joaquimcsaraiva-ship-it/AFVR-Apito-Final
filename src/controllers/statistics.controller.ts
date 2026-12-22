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

import {
  getMatchDetails,
  listMatchIdsWithDetailsByCompetition
} from "../repositories/match-detail.repository";

import {
  calculatePlayerRanking,
  type PlayerRankingMatch
} from "../services/player-ranking.service";

import type {
  FpfMatchDetail
} from "../services/fpf-match-detail-parser.service";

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

export async function getPlayerRankings(
  req: Request,
  res: Response
): Promise<void> {
  const competitionId = Number(req.query.competitionId);

  if (
    !Number.isSafeInteger(competitionId) ||
    competitionId <= 0
  ) {
    res.status(400).json({
      error: "Identificador de competição inválido."
    });
    return;
  }

  try {
    const matches = await listByCompetition(competitionId);

    const playedMatches = matches.filter(
      (match) =>
        match.status === "played" &&
        match.homeScore !== null &&
        match.awayScore !== null
    );

    const matchIds =
      await listMatchIdsWithDetailsByCompetition(
        competitionId
      );

    const matchesById = new Map(
      playedMatches.map((match) => [match.id, match])
    );

    const rankingMatches: PlayerRankingMatch[] = [];

    for (const matchId of matchIds) {
      const match = matchesById.get(matchId);

      if (!match) continue;

      const details = await getMatchDetails(matchId);

      const detail: FpfMatchDetail = {
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        homeFpfClubId: null,
        awayFpfClubId: null,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
        playedAtText: null,
        venue: match.venue,
        players: details.players,
        events: details.events
      };

      rankingMatches.push({
        matchId,
        detail
      });
    }

    const ranking =
      calculatePlayerRanking(rankingMatches);

    const coveragePercentage =
      playedMatches.length > 0
        ? Number((
            ranking.matchesAnalyzed /
            playedMatches.length * 100
          ).toFixed(2))
        : 0;

    res.json({
      competitionId,
      experimental: true,
      coverage: {
        playedMatches: playedMatches.length,
        matchesAnalyzed: ranking.matchesAnalyzed,
        percentage: coveragePercentage
      },
      unresolvedEvents: ranking.unresolvedEvents,
      rankings: ranking.rankings
    });

  } catch (error) {
    console.error("PLAYER_RANKINGS_ERROR", error);

    res.status(500).json({
      error: "Não foi possível obter os rankings."
    });
  }
}
