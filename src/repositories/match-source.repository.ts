import pool from "../config/database";
import { ResultSource } from "../types/result-source";

export interface MatchSource {
  id: number;
  matchId: number;

  source: ResultSource;
  sourcePriority: number;

  sourceUrl: string | null;

  homeScore: number | null;
  awayScore: number | null;

  verified: boolean;
}

export async function saveMatchSource(
  queryable: {
    query: (
      sql: string,
      params?: unknown[]
    ) => Promise<unknown>;
  },
  matchId: number,
  source: ResultSource,
  sourcePriority: number,
  sourceUrl: string | null,
  homeScore: number | null,
  awayScore: number | null,
  verified = false
): Promise<void> {
  await queryable.query(
    `
      INSERT INTO match_sources (
        match_id,
        source,
        source_priority,
        source_url,
        home_score,
        away_score,
        verified
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (match_id, source)
      DO UPDATE SET
        source_priority = EXCLUDED.source_priority,
        source_url = COALESCE(
          EXCLUDED.source_url,
          match_sources.source_url
        ),
        home_score = EXCLUDED.home_score,
        away_score = EXCLUDED.away_score,
        verified = EXCLUDED.verified,
        collected_at = NOW()
    `,

    [
      matchId,
      source,
      sourcePriority,
      sourceUrl,
      homeScore,
      awayScore,
      verified
    ]
  );
}

export async function getMatchSources(
  matchId: number,
  queryable: {
    query: (
      sql: string,
      params?: unknown[]
    ) => Promise<any>;
  } = pool
): Promise<MatchSource[]> {

  const result = await queryable.query(
    `
      SELECT *
      FROM match_sources
      WHERE match_id = $1
      ORDER BY source_priority DESC
    `,
    [matchId]
  );

return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    matchId: Number(row.match_id),

    source: row.source as ResultSource,
    sourcePriority: Number(row.source_priority),

    sourceUrl: row.source_url,

    homeScore:
      row.home_score == null
        ? null
        : Number(row.home_score),

    awayScore:
      row.away_score == null
        ? null
        : Number(row.away_score),

    verified: Boolean(row.verified)
  }));
}