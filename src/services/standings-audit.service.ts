import {
  calculateStandings,
  type CalculatedStanding,
  type StandingMatch
} from "./standings-calculation.service";
import {
  calculatePhaseTotalPoints
} from "./competition-phase-points.service";

export interface StoredStanding {
  competitionId: number;
  groupName: string | null;
  phaseName?: string | null;
  teamName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  pointsNumerator?: number | null;
  pointsDenominator?: number | null;
}

export interface StandingsComparisonResult {
  divergentRows: number;
}

function normalizeGroupName(
  groupName: string | null
): string {
  return String(groupName || "").trim();
}

function standingKey(
  competitionId: number,
  groupName: string | null,
  phaseName: string | null,
  teamName: string
): string {
  return JSON.stringify([
    competitionId,
    phaseName ?? "",
    normalizeGroupName(groupName),
    teamName
  ]);
}
function sameFractionalPoints(
  expectedNumerator: number,
  expectedDenominator: number,
  stored: StoredStanding
): boolean {
  return (
    stored.pointsNumerator === expectedNumerator &&
    stored.pointsDenominator === expectedDenominator
  );
}
function sameStandingValues(
  calculated: CalculatedStanding,
  stored: StoredStanding
): boolean {
  return (
    calculated.played === stored.played &&
    calculated.wins === stored.wins &&
    calculated.draws === stored.draws &&
    calculated.losses === stored.losses &&
    calculated.goalsFor === stored.goalsFor &&
    calculated.goalsAgainst === stored.goalsAgainst &&
    calculated.goalDifference ===
      stored.goalDifference &&
    calculated.points === stored.points
  );
}

export function compareStandings(
  calculated: CalculatedStanding[],
  stored: StoredStanding[]
): StandingsComparisonResult {
  const calculatedByKey =
    new Map(
      calculated.map(standing => [
        standingKey(
          standing.competitionId,
          standing.groupName,
          standing.phaseName ?? null,
          standing.teamName
        ),
        standing
      ])
    );

  const storedByKey =
    new Map(
      stored.map(standing => [
        standingKey(
          standing.competitionId,
          standing.groupName,
          standing.phaseName ?? null,
          standing.teamName
        ),
        standing
      ])
    );

  const allKeys =
    new Set([
      ...calculatedByKey.keys(),
      ...storedByKey.keys()
    ]);
  const firstPhasePoints = new Map<string, number>();

  for (const team of calculated) {
    if (
      team.competitionId === 13 &&
      team.phaseName === "1.ª Fase"
    ) {
      firstPhasePoints.set(
        team.teamName,
        team.points
      );
    }
  }
  let divergentRows = 0;

  for (const key of allKeys) {
    const calculatedStanding =
      calculatedByKey.get(key);

    const storedStanding =
      storedByKey.get(key);
    const isFractionalPhase =
      calculatedStanding?.competitionId === 13 &&
      calculatedStanding?.phaseName === "2.ª Fase";
    let fractionalPointsMatch = true;

    if (isFractionalPhase && calculatedStanding) {
      const firstPoints =
        firstPhasePoints.get(calculatedStanding.teamName);

      if (firstPoints === undefined) {
        fractionalPointsMatch = false;
      } else {
        const expected = calculatePhaseTotalPoints(
          firstPoints,
          calculatedStanding.points
        );

        fractionalPointsMatch =
          storedStanding !== undefined &&
          sameFractionalPoints(
            expected.numerator,
            expected.denominator,
            storedStanding
          );
      }
    }
    if (
      !calculatedStanding ||
      !storedStanding ||
      !sameStandingValues(
        calculatedStanding,
        storedStanding
      ) ||
      !fractionalPointsMatch
    ) {
      divergentRows++;
    }
  }

  return {
    divergentRows
  };
}
export interface AuditableCompetition {
  id: number;
  name: string;
}

export interface StandingsAuditSummaryRow {
  competition_id: number;
  competition_name: string;
  played_matches: number;
  match_groups: number;
  calculated_rows: number;
  stored_rows: number;
  standings_groups: number;
  divergent_rows: number;
  status:
    | "OK"
    | "SEM RESULTADOS"
    | "DIVERGENCIAS";
}
export function buildStandingsAudit(
  competitions: AuditableCompetition[],
  matches: StandingMatch[],
  storedStandings: StoredStanding[]
): StandingsAuditSummaryRow[] {
  const calculation =
    calculateStandings(matches);

  return competitions.map(competition => {
    const competitionMatches =
      matches.filter(
        match =>
          match.competitionId ===
          competition.id
      );

    const calculated =
      calculation.standings.filter(
        standing =>
          standing.competitionId ===
          competition.id
      );

    const stored =
      storedStandings.filter(
        standing =>
          standing.competitionId ===
          competition.id
      );

    const comparison =
      compareStandings(
        calculated,
        stored
      );

    const matchGroups =
      new Set(
        competitionMatches
          .map(match =>
            normalizeGroupName(
              match.groupName
            )
          )
          .filter(Boolean)
      ).size;

    const standingsGroups =
      new Set(
        stored
          .map(standing =>
            normalizeGroupName(
              standing.groupName
            )
          )
          .filter(Boolean)
      ).size;

    const status:
      StandingsAuditSummaryRow["status"] =
        competitionMatches.length === 0 &&
        stored.length === 0
          ? "SEM RESULTADOS"
          : comparison.divergentRows === 0
            ? "OK"
            : "DIVERGENCIAS";

    return {
      competition_id: competition.id,
      competition_name: competition.name,
      played_matches:
        competitionMatches.length,
      match_groups: matchGroups,
      calculated_rows:
        calculated.length,
      stored_rows:
        stored.length,
      standings_groups:
        standingsGroups,
      divergent_rows:
        comparison.divergentRows,
      status
    };
  });
}
