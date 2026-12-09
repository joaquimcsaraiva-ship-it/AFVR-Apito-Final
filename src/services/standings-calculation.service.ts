export interface StandingMatch {
  competitionId: number;
  groupName: string | null;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
}

export interface CalculatedStanding {
  competitionId: number;
  groupName: string;
  teamName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface SkippedStandingMatch {
  competitionId: number;
  homeTeam: string;
  awayTeam: string;
  reason: "missing_group";
}

export interface StandingsCalculationResult {
  standings: CalculatedStanding[];
  skippedMatches: SkippedStandingMatch[];
}

export function calculateStandings(
  matches: StandingMatch[]
): StandingsCalculationResult {
  const standings =
    new Map<string, CalculatedStanding>();

  const skippedMatches:
    SkippedStandingMatch[] = [];

  const competitionsWithGroups =
    new Set<number>(
      matches
        .filter(match =>
          String(
            match.groupName || ""
          ).trim() !== ""
        )
        .map(match =>
          Number(match.competitionId)
        )
    );

  const getTeam = (
    competitionId: number,
    groupName: string,
    teamName: string
  ): CalculatedStanding => {
    const key =
      `${competitionId}:${groupName}:${teamName}`;

    if (!standings.has(key)) {
      standings.set(key, {
        competitionId,
        groupName,
        teamName,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0
      });
    }

    return standings.get(key)!;
  };

  for (const match of matches) {
    const competitionId =
      Number(match.competitionId);

    const groupName =
      String(match.groupName || "").trim();

    if (
      competitionsWithGroups.has(
        competitionId
      ) &&
      !groupName
    ) {
      skippedMatches.push({
        competitionId,
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        reason: "missing_group"
      });

      continue;
    }

    const home =
      getTeam(
        competitionId,
        groupName,
        match.homeTeam
      );

    const away =
      getTeam(
        competitionId,
        groupName,
        match.awayTeam
      );

    const homeScore =
      Number(match.homeScore);

    const awayScore =
      Number(match.awayScore);

    home.played++;
    away.played++;

    home.goalsFor += homeScore;
    home.goalsAgainst += awayScore;

    away.goalsFor += awayScore;
    away.goalsAgainst += homeScore;

    if (homeScore > awayScore) {
      home.wins++;
      home.points += 3;
      away.losses++;
    } else if (homeScore < awayScore) {
      away.wins++;
      away.points += 3;
      home.losses++;
    } else {
      home.draws++;
      away.draws++;
      home.points++;
      away.points++;
    }
  }

  for (const team of standings.values()) {
    team.goalDifference =
      team.goalsFor -
      team.goalsAgainst;
  }

  return {
    standings: [...standings.values()],
    skippedMatches
  };
}