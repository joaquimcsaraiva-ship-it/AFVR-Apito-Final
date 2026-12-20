import pool from "../config/database";

import type {
  AuditableCompetition,
  StoredStanding
} from "../services/standings-audit.service";

import type {
  StandingMatch
} from "../services/standings-calculation.service";

interface CompetitionRow {
  id: number;
  name: string;
}

interface MatchRow {
  competition_id: number;
  group_name: string | null;
  phase_name: string | null;
  home_team: string;
  away_team: string;
  home_score: number;
  away_score: number;
}

interface StandingRow {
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

export interface StandingsAuditData {
  competitions: AuditableCompetition[];
  matches: StandingMatch[];
  storedStandings: StoredStanding[];
}

export async function getStandingsAuditData():
Promise<StandingsAuditData> {
  const [
    competitionsResult,
    matchesResult,
    standingsResult
  ] = await Promise.all([
    pool.query<CompetitionRow>(
      `
      SELECT id, name
      FROM competitions
      WHERE competition_format IN (
        'league',
        'group_knockout'
      )
      ORDER BY id
      `
    ),
    pool.query<MatchRow>(
      `
      SELECT
        m.competition_id,
        m.group_name,
        m.phase_name,
        m.home_team,
        m.away_team,
        m.home_score,
        m.away_score
      FROM matches m
      JOIN competitions c
        ON c.id = m.competition_id
      WHERE m.status = 'played'
        AND m.home_score IS NOT NULL
        AND m.away_score IS NOT NULL
        AND c.competition_format IN (
          'league',
          'group_knockout'
        )
      `
    ),
    pool.query<StandingRow>(
      `
      SELECT
        s.competition_id,
        s.group_name,
        s.phase_name,
        s.team_name,
        s.played,
        s.wins,
        s.draws,
        s.losses,
        s.goals_for,
        s.goals_against,
        s.goal_difference,
        s.points,
        s.points_numerator,
        s.points_denominator
      FROM standings s
      JOIN competitions c
        ON c.id = s.competition_id
      WHERE c.competition_format IN (
        'league',
        'group_knockout'
      )
      `
    )
  ]);

  return {
    competitions:
      competitionsResult.rows.map(row => ({
        id: Number(row.id),
        name: String(row.name)
      })),

    matches:
      matchesResult.rows.map(row => ({
        competitionId:
          Number(row.competition_id),
        groupName:
          row.group_name == null
            ? null
            : String(row.group_name),
        phaseName:
          row.phase_name == null
            ? null
            : String(row.phase_name),
        homeTeam: String(row.home_team),
        awayTeam: String(row.away_team),
        homeScore: Number(row.home_score),
        awayScore: Number(row.away_score)
      })),

    storedStandings:
      standingsResult.rows.map(row => ({
        competitionId:
          Number(row.competition_id),
        groupName:
          row.group_name == null
            ? null
            : String(row.group_name),
        phaseName:
          row.phase_name == null
            ? null
            : String(row.phase_name),
        teamName: String(row.team_name),
        played: Number(row.played),
        wins: Number(row.wins),
        draws: Number(row.draws),
        losses: Number(row.losses),
        goalsFor: Number(row.goals_for),
        goalsAgainst:
          Number(row.goals_against),
        goalDifference:
          Number(row.goal_difference),
        points: Number(row.points),
        pointsNumerator:
          row.points_numerator == null
            ? null
            : Number(row.points_numerator),
        pointsDenominator:
          row.points_denominator == null
            ? null
            : Number(row.points_denominator)
      }))
  };
}