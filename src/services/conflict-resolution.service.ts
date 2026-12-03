import { getMatchSources } from "../repositories/match-source.repository";

export interface ResolutionResult {
  conflictDetected: boolean;
  officialSource: string | null;

  homeScore: number | null;
  awayScore: number | null;

  reasons: string[];
}
export interface DetailedResolutionResult
  extends ResolutionResult {

  reasons: string[];
}
export async function resolveMatch(
  matchId: number,
  queryable?: {
    query: (
      sql: string,
      params?: unknown[]
    ) => Promise<any>;
  }
): Promise<ResolutionResult | null> {

  const sources = await getMatchSources(
    matchId,
    queryable
  );

  if (!sources.length) {
    return null;
  }

     const sourcesWithScores = sources.filter(
    source =>
      source.homeScore !== null &&
      source.awayScore !== null
  );

  const uniqueScores = new Set(
    sourcesWithScores.map(
      source =>
        `${source.homeScore}-${source.awayScore}`
    )
  );
 const reasons: string[] = [];

if (uniqueScores.size > 1) {
  reasons.push("score_mismatch");
}

const conflictDetected =
  reasons.length > 0;

const winnerCandidates =
  sourcesWithScores.length > 0
    ? sourcesWithScores
    : sources;

const winner =
  [...winnerCandidates].sort(
    (a, b) =>
      b.sourcePriority -
      a.sourcePriority
  )[0];

return {
  conflictDetected,
  officialSource: winner.source,

  homeScore: winner.homeScore,
  awayScore: winner.awayScore,

  reasons
};
}