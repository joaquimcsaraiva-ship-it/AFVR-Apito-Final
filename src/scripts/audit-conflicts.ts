import "dotenv/config";

import pool from "../config/database";
import {
  getMatchSources
} from "../repositories/match-source.repository";
import {
  resolveMatch
} from "../services/conflict-resolution.service";

async function main(): Promise<void> {
  const result = await pool.query(`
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
  `);

  console.log("CONFLICT_AUDIT_START", {
    conflicts: result.rows.length
  });

  let wouldResolve = 0;
  let wouldRemain = 0;

  for (const match of result.rows) {
    const matchId = Number(match.id);

    const sources =
      await getMatchSources(matchId);

    const resolution =
      await resolveMatch(matchId);

    const action =
      resolution?.conflictDetected
        ? "KEEP_CONFLICT"
        : "WOULD_RESOLVE";

    if (action === "KEEP_CONFLICT") {
      wouldRemain += 1;
    } else {
      wouldResolve += 1;
    }

    console.log("CONFLICT_AUDIT_MATCH", {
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

  console.log("CONFLICT_AUDIT_FINISH", {
    conflicts: result.rows.length,
    wouldResolve,
    wouldRemain
  });

  await pool.end();
}

main().catch(async error => {
  console.error(
    "CONFLICT_AUDIT_ERROR",
    error instanceof Error
      ? error.stack ?? error.message
      : error
  );

  await pool.end();
  process.exitCode = 1;
});