import "dotenv/config";

import pool from "../config/database";
import {
  getMatchSources
} from "../repositories/match-source.repository";
import {
  resolveMatch
} from "../services/conflict-resolution.service";

export async function auditConflicts(
  apply = false
): Promise<void> {
  const APPLY = apply;
  const client =
    await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(`
      SELECT
        id,
        competition_id,
        home_team,
        away_team,
        played_at,
        home_score,
        away_score,
        official_source,
        verification_status,
        conflict_reasons
      FROM matches
      WHERE conflict_detected = TRUE
      ORDER BY played_at DESC NULLS LAST
      FOR UPDATE
    `);

    console.log("CONFLICT_RECONCILIATION_START", {
      mode: APPLY ? "apply" : "dry-run",
      conflicts: result.rows.length
    });

    let wouldResolve = 0;
    let wouldRemain = 0;
    let resolved = 0;
    let remaining = 0;

    for (const match of result.rows) {
      const matchId =
        Number(match.id);

      const sources =
        await getMatchSources(
          matchId,
          client
        );

      const resolution =
        await resolveMatch(
          matchId,
          client
        );

      const conflictRemains =
        resolution === null ||
        resolution.conflictDetected ||
        !["fpf", "afvr"].includes(
          resolution.officialSource ?? ""
        ) ||
        resolution.homeScore === null ||
        resolution.awayScore === null;
      const action =
        conflictRemains
          ? "KEEP_CONFLICT"
          : APPLY
            ? "RESOLVED"
            : "WOULD_RESOLVE";

      if (conflictRemains) {
        wouldRemain += 1;

        if (APPLY) {
          remaining += 1;

          await client.query(
            `
              UPDATE matches
              SET
                official_source = $2,
                home_score = $3,
                away_score = $4,
                source = $2,
                verification_status = 'conflict',
                conflict_detected = TRUE,
                conflict_reasons = $5,
                updated_at = NOW()
              WHERE id = $1
            `,
            [
              matchId,
              resolution?.officialSource ?? null,
              resolution?.homeScore ?? null,
              resolution?.awayScore ?? null,
              JSON.stringify(
                resolution?.reasons ?? []
              )
            ]
          );
        }
      } else {
        wouldResolve += 1;

        if (APPLY) {
          resolved += 1;

          await client.query(
            `
              UPDATE matches
              SET
                official_source = $2,
                home_score = $3,
                away_score = $4,
                source = $2,
                verification_status = 'official',
                conflict_detected = FALSE,
                conflict_reasons = NULL,
                updated_at = NOW()
              WHERE id = $1
                AND conflict_detected = TRUE
            `,
            [
              matchId,
              resolution?.officialSource ?? null,
              resolution?.homeScore ?? null,
              resolution?.awayScore ?? null
            ]
          );
        }
      }

      console.log("CONFLICT_RECONCILIATION_MATCH", {
        matchId,
        competitionId:
          Number(match.competition_id),
        homeTeam: match.home_team,
        awayTeam: match.away_team,
        playedAt: match.played_at,
        currentScore: [
          match.home_score,
          match.away_score
        ],
        currentOfficialSource:
          match.official_source,
        currentVerificationStatus:
          match.verification_status,
        currentReasons:
          match.conflict_reasons,
        sources: sources.map(source => ({
          source: source.source,
          priority: source.sourcePriority,
          score: [
            source.homeScore,
            source.awayScore
          ],
          verified: source.verified
        })),
        resolution,
        action
      });
    }

    if (APPLY) {
      await client.query("COMMIT");
    } else {
      await client.query("ROLLBACK");
    }

    console.log("CONFLICT_RECONCILIATION_FINISH", {
      mode: APPLY ? "apply" : "dry-run",
      conflicts: result.rows.length,
      wouldResolve,
      wouldRemain,
      resolved,
      remaining
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  auditConflicts(process.argv.includes("--apply")).catch(error => {
    console.error(
      "CONFLICT_RECONCILIATION_ERROR",
      error instanceof Error
        ? error.stack ?? error.message
        : error
    );

    process.exitCode = 1;
  });
}