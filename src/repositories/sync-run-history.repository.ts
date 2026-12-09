import pool from "../config/database";

export type SyncRunStatus =
  | "running"
  | "completed"
  | "failed"
  | "skipped"
  | "blocked";

export interface SyncRunHistory {
  id: number;
  source: string;
  status: SyncRunStatus;
  startedAt: Date;
  finishedAt: Date | null;
  competitionsSynced: number;
  matchesSaved: number;
  failed: number;
  message: string | null;
}

interface SyncRunHistoryRow {
  id: number;
  source: string;
  status: SyncRunStatus;
  started_at: Date;
  finished_at: Date | null;
  competitions_synced: number;
  matches_saved: number;
  failed: number;
  message: string | null;
}

function mapRow(
  row: SyncRunHistoryRow
): SyncRunHistory {
  return {
    id: row.id,
    source: row.source,
    status: row.status,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    competitionsSynced:
      row.competitions_synced,
    matchesSaved: row.matches_saved,
    failed: row.failed,
    message: row.message
  };
}

export async function startSyncRun(
  source: string
): Promise<SyncRunHistory> {
  const result =
    await pool.query<SyncRunHistoryRow>(
      `
        INSERT INTO sync_run_history (
          source,
          status,
          started_at
        )
        VALUES (
          $1,
          'running',
          NOW()
        )
        RETURNING *
      `,
      [source]
    );

  return mapRow(result.rows[0]!);
}

export async function finishSyncRun(
  id: number,
  status: Exclude<SyncRunStatus, "running">,
  competitionsSynced: number,
  matchesSaved: number,
  failed: number,
  message: string | null = null
): Promise<SyncRunHistory> {
  const result =
    await pool.query<SyncRunHistoryRow>(
      `
        UPDATE sync_run_history
        SET
          status = $2,
          finished_at = NOW(),
          competitions_synced = $3,
          matches_saved = $4,
          failed = $5,
          message = $6
        WHERE id = $1
        RETURNING *
      `,
      [
        id,
        status,
        competitionsSynced,
        matchesSaved,
        failed,
        message
      ]
    );

  if (!result.rowCount) {
    throw new Error(
      `Execução de sincronização ${id} não encontrada.`
    );
  }

  return mapRow(result.rows[0]!);
}

export async function recordFinishedSyncRun(
  source: string,
  status: "skipped" | "blocked",
  message: string | null = null
): Promise<SyncRunHistory> {
  const result =
    await pool.query<SyncRunHistoryRow>(
      `
        INSERT INTO sync_run_history (
          source,
          status,
          started_at,
          finished_at,
          message
        )
        VALUES (
          $1,
          $2,
          NOW(),
          NOW(),
          $3
        )
        RETURNING *
      `,
      [
        source,
        status,
        message
      ]
    );

  return mapRow(result.rows[0]!);
}
export async function listRecentSyncRuns(
  source: string,
  limit = 20
): Promise<SyncRunHistory[]> {
  const safeLimit =
    Math.max(1, Math.min(100, Math.trunc(limit)));

  const result =
    await pool.query<SyncRunHistoryRow>(
      `
        SELECT *
        FROM sync_run_history
        WHERE source = $1
        ORDER BY started_at DESC, id DESC
        LIMIT $2
      `,
      [source, safeLimit]
    );

  return result.rows.map(mapRow);
}