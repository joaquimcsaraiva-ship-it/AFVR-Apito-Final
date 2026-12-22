import type {
  MatchResult
} from "../repositories/result.repository";

import {
  calculateTeamStatistics,
  calculateHomeAwayStatistics,
  calculateRecentForm
} from "./team-statistics.service";

export interface TeamComparison {
  competitionId: number;

  teamA: {
    name: string;
    general: ReturnType<typeof calculateTeamStatistics>;
    homeAway: ReturnType<typeof calculateHomeAwayStatistics>;
    recentForm: ReturnType<typeof calculateRecentForm>;
  };

  teamB: {
    name: string;
    general: ReturnType<typeof calculateTeamStatistics>;
    homeAway: ReturnType<typeof calculateHomeAwayStatistics>;
    recentForm: ReturnType<typeof calculateRecentForm>;
  };
}

export function compareTeams(
  matches: MatchResult[],
  competitionId: number,
  teamAName: string,
  teamBName: string
): TeamComparison {
  if (
    !Number.isSafeInteger(competitionId) ||
    competitionId <= 0
  ) {
    throw new Error("Identificador de competição inválido.");
  }

  const teamA = teamAName.trim();
  const teamB = teamBName.trim();

  if (!teamA || !teamB || teamA === teamB) {
    throw new Error("Selecione duas equipas diferentes.");
  }

  const competitionMatches = matches.filter(
    (match) => match.competitionId === competitionId
  );

  const buildTeam = (name: string) => ({
    name,
    general: calculateTeamStatistics(
      competitionMatches,
      name
    ),
    homeAway: calculateHomeAwayStatistics(
      competitionMatches,
      name
    ),
    recentForm: calculateRecentForm(
      competitionMatches,
      name
    )
  });

  return {
    competitionId,
    teamA: buildTeam(teamA),
    teamB: buildTeam(teamB)
  };
}