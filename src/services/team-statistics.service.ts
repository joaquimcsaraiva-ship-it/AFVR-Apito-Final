import type { MatchResult } from "../repositories/result.repository";

export interface TeamStatistics {
  teamName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  averageGoalsFor: number;
  averageGoalsAgainst: number;
}

export function calculateTeamStatistics(
  matches: MatchResult[],
  teamName: string
): TeamStatistics {
  const statistics: TeamStatistics = {
    teamName,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0,
    points: 0,
    averageGoalsFor: 0,
    averageGoalsAgainst: 0
  };

  for (const match of matches) {
    if (
      match.status !== "played" ||
      match.homeScore === null ||
      match.awayScore === null
    ) {
      continue;
    }

    const isHome = match.homeTeam === teamName;
    const isAway = match.awayTeam === teamName;

    if (!isHome && !isAway) {
      continue;
    }

    const goalsFor = isHome
      ? match.homeScore
      : match.awayScore;

    const goalsAgainst = isHome
      ? match.awayScore
      : match.homeScore;

    statistics.played++;
    statistics.goalsFor += goalsFor;
    statistics.goalsAgainst += goalsAgainst;

    if (goalsFor > goalsAgainst) {
      statistics.wins++;
      statistics.points += 3;
    } else if (goalsFor < goalsAgainst) {
      statistics.losses++;
    } else {
      statistics.draws++;
      statistics.points++;
    }
  }

  statistics.goalDifference =
    statistics.goalsFor - statistics.goalsAgainst;

  if (statistics.played > 0) {
    statistics.averageGoalsFor =
      statistics.goalsFor / statistics.played;

    statistics.averageGoalsAgainst =
      statistics.goalsAgainst / statistics.played;
  }

  return statistics;
}
export interface TeamHomeAwayStatistics {
  home: TeamStatistics;
  away: TeamStatistics;
}

export function calculateHomeAwayStatistics(
  matches: MatchResult[],
  teamName: string
): TeamHomeAwayStatistics {
  const homeMatches = matches.filter(
    (match) => match.homeTeam === teamName
  );

  const awayMatches = matches.filter(
    (match) => match.awayTeam === teamName
  );

  return {
    home: calculateTeamStatistics(homeMatches, teamName),
    away: calculateTeamStatistics(awayMatches, teamName)
  };
}
export interface TeamRecentForm {
  teamName: string;
  results: Array<"V" | "E" | "D">;
  statistics: TeamStatistics;
}

export function calculateRecentForm(
  matches: MatchResult[],
  teamName: string,
  limit = 5
): TeamRecentForm {
  const recentMatches = matches
    .filter((match) =>
      match.status === "played" &&
      match.homeScore !== null &&
      match.awayScore !== null &&
      match.playedAt !== null &&
      (match.homeTeam === teamName ||
       match.awayTeam === teamName)
    )
    .sort(
      (a, b) =>
        b.playedAt!.getTime() -
        a.playedAt!.getTime()
    )
    .slice(0, limit);

  const results = recentMatches.map((match) => {
    const isHome = match.homeTeam === teamName;

    const goalsFor = isHome
      ? match.homeScore!
      : match.awayScore!;

    const goalsAgainst = isHome
      ? match.awayScore!
      : match.homeScore!;

    if (goalsFor > goalsAgainst) return "V";
    if (goalsFor < goalsAgainst) return "D";
    return "E";
  });

  return {
    teamName,
    results,
    statistics: calculateTeamStatistics(
      recentMatches,
      teamName
    )
  };
}