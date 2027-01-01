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