import "dotenv/config";

import pool from "../config/database";

function normalizeTeamName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

interface MatchRow {
  id: number | string;
  competition_id: number | string;
  external_id: string | null;
  home_team: string;
  away_team: string;
  played_at: Date | string | null;
  home_score: number | null;
  away_score: number | null;
  status: string;
  source: string;
  official_source: string | null;
  verification_status: string | null;
}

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

  const groups =
    new Map<string, MatchRow[]>();

  for (const row of result.rows as MatchRow[]) {
    const day =
      new Date(row.played_at as Date | string)
        .toISOString()
        .slice(0, 10);

    const key = [
      Number(row.competition_id),
      normalizeTeamName(row.home_team),
      normalizeTeamName(row.away_team),
      day
    ].join("|");

    const matches =
      groups.get(key) ?? [];

    matches.push(row);
    groups.set(key, matches);
  }

  const duplicates =
    [...groups.entries()]
      .filter(([, matches]) =>
        matches.length > 1
      )
      .map(([key, matches]) => {
        const scores =
          new Set(
            matches.map(match =>
              `${match.home_score ?? "null"}-${
                match.away_score ?? "null"
              }`
            )
          );

        return {
          key,
          competitionId:
            Number(matches[0].competition_id),
          day:
            new Date(
              matches[0].played_at as Date | string
            )
              .toISOString()
              .slice(0, 10),
          homeTeam: matches[0].home_team,
          awayTeam: matches[0].away_team,
          total: matches.length,
          conflictingScores:
            scores.size > 1,
          matches: matches.map(match => ({
            id: Number(match.id),
            externalId: match.external_id,
            homeTeam: match.home_team,
            awayTeam: match.away_team,
            score: [
              match.home_score,
              match.away_score
            ],
            status: match.status,
            source: match.source,
            officialSource:
              match.official_source,
            verificationStatus:
              match.verification_status
          }))
        };
      });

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