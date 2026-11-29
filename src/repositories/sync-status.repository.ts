import pool from "../config/database";

export interface SyncStatus {
  source: string;
  lastSuccessAt: Date | null;
  competitionsSynced: number;
  matchesSaved: number;
  failed: number;
  updatedAt: Date;
}

interface SyncStatusRow {
  source: string;
  last_success_at: Date | null;
  competitions_synced: number;
  matches_saved: number;
  failed: number;
  updated_at: Date;
}

function mapRow(
  row: SyncStatusRow
): SyncStatus {
  return {
    source: row.source,
    lastSuccessAt: row.last_success_at,
    competitionsSynced:
      row.competitions_synced,
    matchesSaved: row.matches_saved,
    failed: row.failed,
    updatedAt: row.updated_at
  };
}

export async function markSuccessfulSync(
  source: string,
  competitionsSynced: number,
  matchesSaved: number,
  failed: number
): Promise<SyncStatus> {
  const result =
    await pool.query<SyncStatusRow>(
      `
        INSERT INTO sync_status (
          source,
          last_success_at,
          competitions_synced,
          matches_saved,
          failed,
          updated_at
        )
        VALUES (
          $1,
          NOW(),
          $2,
          $3,
          $4,
          NOW()
        )
        ON CONFLICT (source)
        DO UPDATE SET
          last_success_at = NOW(),
          competitions_synced =
            EXCLUDED.competitions_synced,
          matches_saved =
            EXCLUDED.matches_saved,
          failed =
            EXCLUDED.failed,
          updated_at = NOW()
        RETURNING *
      `,
      [
        source,
        competitionsSynced,
        matchesSaved,
        failed
      ]
    );

  return mapRow(result.rows[0]!);
}

export async function getSyncStatus(
  source: string
): Promise<SyncStatus | null> {
  const result =
    await pool.query<SyncStatusRow>(
      `
        SELECT
          source,
          last_success_at,
          competitions_synced,
          matches_saved,
          failed,
          updated_at
        FROM sync_status
        WHERE source = $1
        LIMIT 1
      `,
      [source]
    );

  if (!result.rowCount) {
    return null;
  }

  return mapRow(result.rows[0]!);
}