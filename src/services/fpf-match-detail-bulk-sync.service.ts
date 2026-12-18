import type {
  FpfMatch
} from "./fpf.service";

import {
  syncFpfMatchDetail
} from "./fpf-match-detail-sync.service";

import {
  checkFpfMatchDetailEligibility
} from "./fpf-match-detail-eligibility.service";

export interface FpfMatchDetailBulkFailure {
  fpfMatchId: number;
  message: string;
}
export interface FpfMatchDetailSyncBudget {
  remaining: number;
}

export interface FpfMatchDetailBulkSyncResult {
  total: number;
  persisted: number;
  skipped: number;
  skippedIneligible: number;
  skippedByBudget: number;
  skippedBySync: number;
  failed: number;
  failures: FpfMatchDetailBulkFailure[];
}

export async function syncFpfMatchDetailsBulk(
  matches: FpfMatch[],
  budget?: FpfMatchDetailSyncBudget
): Promise<FpfMatchDetailBulkSyncResult> {
  let persisted = 0;
  let skipped = 0;
  let skippedIneligible = 0;
  let skippedByBudget = 0;
  let skippedBySync = 0;
  let failed = 0;

  const failures: FpfMatchDetailBulkFailure[] = [];

  for (const match of matches) {
    try {
      const eligibility =
        await checkFpfMatchDetailEligibility(
          match
        );

      if (!eligibility.eligible) {
        skipped += 1;
        skippedIneligible += 1;
        continue;
      }

      if (budget && budget.remaining <= 0) {
        skipped += 1;
        skippedByBudget += 1;
        continue;
      }

      if (budget) {
        budget.remaining -= 1;
      }

      const result =
        await syncFpfMatchDetail(match);

      if (
        "status" in result &&
        result.status === "skipped"
      ) {
        skipped += 1;
        skippedBySync += 1;
      } else {
        persisted += 1;
      }
    } catch (error) {
      failed += 1;

      failures.push({
        fpfMatchId: match.fpfMatchId,
        message:
          error instanceof Error
            ? error.message
            : String(error)
      });
    }
  }

  return {
    total: matches.length,
    persisted,
    skipped,
    skippedIneligible,
    skippedByBudget,
    skippedBySync,
    failed,
    failures
  };
}