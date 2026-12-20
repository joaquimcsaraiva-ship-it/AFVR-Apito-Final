import pool from "../config/database";

export interface Standing {
  id: number;
  competitionId: number;
  groupName: string | null;
  phaseName: string | null;
  teamName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  pointsNumerator: number | null;
  pointsDenominator: number | null;
}

interface StandingRow {
  id: number;
  competition_id: number;
  group_name: string | null;
  phase_name: string | null;
  team_name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
  points_numerator: string | number | null;
  points_denominator: string | number | null;
}

function mapRow(row: StandingRow): Standing {
  return {
    id: row.id,
    competitionId: row.competition_id,
    groupName: row.group_name,
    phaseName: row.phase_name ?? null,
    teamName: row.team_name,
    played: row.played,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    goalsFor: row.goals_for,
    goalsAgainst: row.goals_against,
    goalDifference: row.goal_difference,
    points: row.points,
    pointsNumerator:
      row.points_numerator == null
        ? null
        : Number(row.points_numerator),
    pointsDenominator:
      row.points_denominator == null
        ? null
        : Number(row.points_denominator)
  };
}

export async function getByCompetitionId(
  competitionId: number
): Promise<Standing[]> {
  const result = await pool.query<StandingRow>(
    `
    SELECT *
    FROM standings
    WHERE competition_id = $1
    ORDER BY
      (
        COALESCE(
          points_numerator::numeric / NULLIF(points_denominator, 0),
          points
        )
      ) DESC,
      goal_difference DESC,
      goals_for DESC,
      team_name ASC
    `,
    [competitionId]
  );

  return result.rows.map(mapRow);
}