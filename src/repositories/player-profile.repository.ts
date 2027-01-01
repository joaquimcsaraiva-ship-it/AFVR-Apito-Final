import pool from "../config/database";

export interface PlayerProfile {
  id: number;
  fpfPlayerId: number;
  displayName: string;
  photoUrl: string | null;
}

export async function getPlayerProfileByFpfId(
  fpfPlayerId: number
): Promise<PlayerProfile | null> {
  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0
  ) {
    return null;
  }

const result = await pool.query(
  `
    SELECT
      id,
      fpf_player_id AS "fpfPlayerId",
      display_name AS "displayName",
      NULL::text AS "photoUrl"
    FROM player_profiles
    WHERE fpf_player_id = $1
    LIMIT 1
  `,
  [fpfPlayerId]
);

  if (!result.rows.length) {
    return null;
  }

  const row = result.rows[0];

  return {
    id: Number(row.id),
    fpfPlayerId: Number(row.fpfPlayerId),
    displayName: String(row.displayName),
    photoUrl: row.photoUrl ?? null
  };
}
export interface PlayerMatchAppearance {
  matchId: number;
  competitionId: number;
  competitionName: string;
  playedAt: Date | null;
  homeTeam: string;
  awayTeam: string;
  clubName: string;
  team: "home" | "away";
  role: "starter" | "substitute";
  shirtNumber: number | null;
  status: string;
}

export async function listPlayerMatchAppearances(
  fpfPlayerId: number
): Promise<PlayerMatchAppearance[]> {
  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0
  ) {
    return [];
  }

  const result = await pool.query(
    `
      SELECT
  m.id AS "matchId",
  m.competition_id AS "competitionId",
  c.name AS "competitionName",
  m.played_at AS "playedAt",
        m.home_team AS "homeTeam",
        m.away_team AS "awayTeam",
        mp.team,
        mp.role,
        mp.shirt_number AS "shirtNumber",
        m.status
      FROM match_players mp
INNER JOIN matches m
  ON m.id = mp.match_id
INNER JOIN competitions c
  ON c.id = m.competition_id
WHERE mp.fpf_player_id = $1
      ORDER BY
        m.played_at DESC NULLS LAST,
        m.id DESC
    `,
    [fpfPlayerId]
  );

return result.rows.map(row => ({
  matchId: Number(row.matchId),
  competitionId: Number(row.competitionId),
  competitionName: String(row.competitionName),
  playedAt: row.playedAt ?? null,
    homeTeam: String(row.homeTeam),
    awayTeam: String(row.awayTeam),
  clubName:
    row.team === "home"
      ? String(row.homeTeam)
      : String(row.awayTeam),
    team: row.team,
    role: row.role,
    shirtNumber:
      row.shirtNumber == null
        ? null
        : Number(row.shirtNumber),
    status: String(row.status)
  }));
}
export interface TeamPlayer {
  fpfPlayerId: number;
  displayName: string;
  shirtNumber: number | null;
  appearances: number;
  starts: number;
  substitutes: number;
competitions: {
  competitionId: number;
  competitionName: string;
  appearances: number;
  starts: number;
  substitutes: number;
}[];
  photoUrl: null;
}

export async function listTeamPlayers(
  teamName: string
): Promise<TeamPlayer[]> {
  const name = teamName.trim();

  if (!name || name.length > 180) {
    return [];
  }

  const result = await pool.query(
    `
      WITH participations AS (
        SELECT
          mp.fpf_player_id,
          mp.name,
          mp.shirt_number,
          mp.role,
          m.id AS match_id,
m.competition_id,
m.played_at,
          ROW_NUMBER() OVER (
            PARTITION BY mp.fpf_player_id
            ORDER BY
              m.played_at DESC NULLS LAST,
              m.id DESC
          ) AS latest
        FROM match_players mp
        JOIN matches m
          ON m.id = mp.match_id
        WHERE mp.fpf_player_id IS NOT NULL
          AND (
            (
              mp.team = 'home'
              AND LOWER(TRIM(m.home_team)) =
                  LOWER(TRIM($1))
            )
            OR
            (
              mp.team = 'away'
              AND LOWER(TRIM(m.away_team)) =
                  LOWER(TRIM($1))
            )
          )
      )
      SELECT
        p.fpf_player_id AS "fpfPlayerId",
        COALESCE(
          pp.display_name,
          MIN(p.name)
        ) AS "displayName",
        MAX(p.shirt_number)
          FILTER (WHERE p.latest = 1)
          AS "shirtNumber",
        COUNT(DISTINCT p.match_id)::int
          AS appearances,
        COUNT(DISTINCT p.match_id)
          FILTER (WHERE p.role = 'starter')::int
          AS starts,
        COUNT(DISTINCT p.match_id)
  FILTER (WHERE p.role = 'substitute')::int
  AS substitutes,
COALESCE(
  (
    SELECT json_agg(
      json_build_object(
        'competitionId', c.id,
        'competitionName', c.name,
        'appearances', (
          SELECT COUNT(DISTINCT p3.match_id)
          FROM participations p3
          WHERE p3.fpf_player_id = p.fpf_player_id
            AND p3.competition_id = c.id
        ),
        'starts', (
          SELECT COUNT(DISTINCT p3.match_id)
          FROM participations p3
          WHERE p3.fpf_player_id = p.fpf_player_id
            AND p3.competition_id = c.id
            AND p3.role = 'starter'
        ),
        'substitutes', (
          SELECT COUNT(DISTINCT p3.match_id)
          FROM participations p3
          WHERE p3.fpf_player_id = p.fpf_player_id
            AND p3.competition_id = c.id
            AND p3.role = 'substitute'
        )
      )
      ORDER BY c.name
    )
    FROM competitions c
    WHERE c.id IN (
      SELECT DISTINCT p2.competition_id
      FROM participations p2
      WHERE p2.fpf_player_id = p.fpf_player_id
    )
  ),
  '[]'::json
) AS "competitions"
      FROM participations p
      LEFT JOIN player_profiles pp
        ON pp.fpf_player_id = p.fpf_player_id
      GROUP BY
        p.fpf_player_id,
        pp.display_name
      ORDER BY "displayName"
      LIMIT 200
    `,
    [name]
  );

  return result.rows.map(row => ({
    fpfPlayerId: Number(row.fpfPlayerId),
    displayName: String(row.displayName),
    shirtNumber:
      row.shirtNumber == null
        ? null
        : Number(row.shirtNumber),
    appearances: Number(row.appearances),
    starts: Number(row.starts),
    substitutes: Number(row.substitutes),
competitions: Array.isArray(row.competitions)
  ? row.competitions.map((competition: {
      competitionId: number;
      competitionName: string;
      appearances: number | string;
      starts: number | string;
      substitutes: number | string;
    }) => ({
      competitionId: Number(competition.competitionId),
      competitionName: String(competition.competitionName),
      appearances: Number(competition.appearances),
      starts: Number(competition.starts),
      substitutes: Number(competition.substitutes)
    }))
  : [],
photoUrl: null
  }));
}
export interface PlayerProfileSearchResult {
  id: number;
  fpfPlayerId: number;
  displayName: string;
}

export async function searchPlayerProfiles(
  searchTerm: string
): Promise<PlayerProfileSearchResult[]> {
  const term = searchTerm.trim();

  if (!term || term.length > 100) {
    return [];
  }

  const result = await pool.query(
    `
      SELECT
        id,
        fpf_player_id AS "fpfPlayerId",
        display_name AS "displayName"
      FROM player_profiles
      WHERE
        fpf_player_id::text = $1
        OR display_name ILIKE $2 ESCAPE '!'
      ORDER BY display_name ASC, fpf_player_id ASC
      LIMIT 20
    `,
    [
      term,
      `%${term.replace(/[!%_]/g, "!$&")}%`
    ]
  );

  return result.rows.map(row => ({
    id: Number(row.id),
    fpfPlayerId: Number(row.fpfPlayerId),
    displayName: String(row.displayName)
  }));
}