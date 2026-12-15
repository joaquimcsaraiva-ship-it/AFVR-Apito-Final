import type {
  FpfMatch
} from "./fpf.service";

import {
  findMatchIdByFpfMatchId,
  getMatchDetailCounts
} from "../repositories/match-detail.repository";

export type FpfMatchDetailEligibilityResult =
  | {
      eligible: false;
      reason:
        | "not_played"
        | "missing_details_url"
        | "match_not_found";
    }
  | {
      eligible: true;
      reason: "missing_details";
      matchId: number;
      players: number;
      events: number;
    }
  | {
      eligible: false;
      reason: "details_already_present";
      matchId: number;
      players: number;
      events: number;
    };

export async function checkFpfMatchDetailEligibility(
  match: FpfMatch
): Promise<FpfMatchDetailEligibilityResult> {
  if (match.status !== "played") {
    return {
      eligible: false,
      reason: "not_played"
    };
  }

  if (!match.detailsUrl) {
    return {
      eligible: false,
      reason: "missing_details_url"
    };
  }

  const matchId =
    await findMatchIdByFpfMatchId(
      match.fpfMatchId
    );

  if (matchId === null) {
    return {
      eligible: false,
      reason: "match_not_found"
    };
  }

  const counts =
    await getMatchDetailCounts(matchId);

  if (
    counts.players === 0 &&
    counts.events === 0
  ) {
    return {
      eligible: true,
      reason: "missing_details",
      matchId,
      players: counts.players,
      events: counts.events
    };
  }

  return {
    eligible: false,
    reason: "details_already_present",
    matchId,
    players: counts.players,
    events: counts.events
  };
}
