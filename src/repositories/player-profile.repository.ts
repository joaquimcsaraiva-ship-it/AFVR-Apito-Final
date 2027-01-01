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