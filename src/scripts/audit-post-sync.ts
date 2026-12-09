import "dotenv/config";

import pool from "../config/database";
import {
  runPostSyncAudit
} from "../services/post-sync-audit.service";
import type {
  DuplicateAuditMatch
} from "../services/match-duplicate-audit.service";

async function run(): Promise<void> {
  const result =
    await pool.query<DuplicateAuditMatch>(`
      SELECT
        id,
        competition_id,
        external_id,
        home_team,
        away_team,
        played_at,
        home_score,
        away_score,
        status,
        source,
        official_source,
        verification_status
      FROM matches
      ORDER BY
        competition_id,
        played_at NULLS LAST,
        id
    `);

  const audit =
    runPostSyncAudit(result.rows);

  console.log("POST_SYNC_AUDIT_START", {
    matches: result.rows.length
  });

  for (const issue of audit.issues) {
    console.log(
      "POST_SYNC_AUDIT_ISSUE",
      issue
    );
  }

  console.log("POST_SYNC_AUDIT_FINISH", {
    status: audit.status,
    matchesChecked: audit.matchesChecked,
    duplicateGroups:
      audit.duplicates.groups,
    duplicateRows:
      audit.duplicates.rows,
    conflictingScores:
      audit.duplicates.conflictingScores,
    integrityIssues:
      audit.integrity.issues
  });

  await pool.end();
}

run().catch(async error => {
  console.error(
    "POST_SYNC_AUDIT_ERROR",
    error instanceof Error
      ? error.stack ?? error.message
      : error
  );

  await pool.end();
  process.exitCode = 1;
});