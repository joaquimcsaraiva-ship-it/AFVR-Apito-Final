import "dotenv/config";

import pool from "../config/database";
import {
  auditMatchDuplicates,
  type DuplicateAuditMatch
} from "../services/match-duplicate-audit.service";

async function run(): Promise<void> {
  const result = await pool.query(`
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
    WHERE
      home_team IS NOT NULL
      AND away_team IS NOT NULL
      AND played_at IS NOT NULL
    ORDER BY
      competition_id,
      played_at,
      id
  `);

  const audit =
    auditMatchDuplicates(
      result.rows as DuplicateAuditMatch[]
    );

  const duplicates =
    audit.duplicates;
  console.log("DUPLICATE_AUDIT_START", {
    matches: result.rows.length
  });

  for (const duplicate of duplicates) {
    console.log(
      "DUPLICATE_AUDIT_GROUP",
      duplicate
    );
  }

  console.log("DUPLICATE_AUDIT_FINISH", {
    matches: result.rows.length,
    duplicateGroups: duplicates.length,
    duplicateRows: duplicates.reduce(
      (total, duplicate) =>
        total + duplicate.total,
      0
    ),
    groupsWithConflictingScores:
      duplicates.filter(
        duplicate =>
          duplicate.conflictingScores
      ).length
  });

  await pool.end();
}

run().catch(async error => {
  console.error(
    "DUPLICATE_AUDIT_ERROR",
    error instanceof Error
      ? error.stack ?? error.message
      : error
  );

  await pool.end();
  process.exitCode = 1;
});