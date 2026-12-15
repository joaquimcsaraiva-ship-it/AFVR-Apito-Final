import {
  fetchFpfMatchDetail,
  type FpfMatch
} from "./fpf.service";

import {
  persistParsedFpfMatchDetail,
  type PersistFpfMatchDetailResult
} from "./fpf-match-detail.service";
export interface SkippedFpfMatchDetailResult {
  fpfMatchId: number;
  status: "skipped";
  reason: "missing_details_url";
}

export type SyncFpfMatchDetailResult =
  | PersistFpfMatchDetailResult
  | SkippedFpfMatchDetailResult;
export async function syncFpfMatchDetail(
  match: FpfMatch
): Promise<SyncFpfMatchDetailResult> {
  if (!match.detailsUrl) {
    return {
      fpfMatchId: match.fpfMatchId,
      status: "skipped",
      reason: "missing_details_url"
    };
  }

  const detail =
    await fetchFpfMatchDetail(
      match.detailsUrl
    );

  return persistParsedFpfMatchDetail(
    match.fpfMatchId,
    detail
  );
}