import { createHash } from "crypto";

export interface RescheduleAuditMatch {
  id: number;
  competition_id: number;
  fpf_competition_id?: number | null;
  external_id: string | null;
  home_team: string;
  away_team: string;
  played_at: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
  source: string;
  phase_name?: string | null;
  group_name?: string | null;
}

export interface RescheduleCandidate {
  competitionId: number;
  matchIds: number[];
  dates: [string, string];
  sameTime: boolean;
  status: "pending_review";
  priority: "high" | "normal";
}

export interface RescheduleAuditResult {
  candidates: RescheduleCandidate[];
}

function normalizeTeam(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}
export function hasSyntheticFpfId(
  match: RescheduleAuditMatch
): boolean {
  if (
    !match.fpf_competition_id ||
    !match.external_id ||
    !match.external_id.startsWith("fpf:")
  ) {
    return false;
  }

  const stableKey = [
    match.fpf_competition_id,
    match.home_team,
    match.away_team,
    match.played_at
  ]
    .join("|")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const syntheticId = Number.parseInt(
    createHash("sha256")
      .update(stableKey)
      .digest("hex")
      .slice(0, 8),
    16
  );

  return match.external_id === `fpf:${syntheticId}`;
}
export function auditMatchReschedules(
  matches: RescheduleAuditMatch[]
): RescheduleAuditResult {
  const candidates: RescheduleCandidate[] = [];

  for (let i = 0; i < matches.length; i++) {
    for (let j = i + 1; j < matches.length; j++) {
      const first = matches[i]!;
      const second = matches[j]!;

      if (
        first.competition_id !== second.competition_id ||
        normalizeTeam(first.home_team) !==
          normalizeTeam(second.home_team) ||
        normalizeTeam(first.away_team) !==
          normalizeTeam(second.away_team)
      ) {
        continue;
      }

      if (
        first.group_name &&
        second.group_name &&
        normalizeTeam(first.group_name) !==
          normalizeTeam(second.group_name)
      ) {
        continue;
      }
      if (
        first.phase_name &&
        second.phase_name &&
        normalizeTeam(first.phase_name) !==
          normalizeTeam(second.phase_name)
      ) {
        continue;
      }
      // Ignorar registos com o mesmo identificador FPF.
      if (
        first.external_id !== null &&
        second.external_id !== null &&
        first.external_id === second.external_id
      ) {
        continue;
      }
      const firstDate = new Date(first.played_at);
      const secondDate = new Date(second.played_at);

      if (
        !Number.isFinite(firstDate.getTime()) ||
        !Number.isFinite(secondDate.getTime())
      ) {
        continue;
      }

      const firstDay = firstDate.toISOString().slice(0, 10);
      const secondDay = secondDate.toISOString().slice(0, 10);

      if (firstDay === secondDay) {
        continue;
      }
      const differenceDays = Math.abs(
      firstDate.getTime() - secondDate.getTime()
      ) / (1000 * 60 * 60 * 24);

      if (differenceDays > 7) {
     continue;
      }
      const isScheduled = (match: RescheduleAuditMatch) =>
        match.status === "scheduled" &&
        match.home_score === null &&
        match.away_score === null;

      const isPlayed = (match: RescheduleAuditMatch) =>
        match.status === "played" &&
        match.home_score !== null &&
        match.away_score !== null;

      const validPair =
        (isScheduled(first) && isScheduled(second)) ||
        (isScheduled(first) &&
          isPlayed(second) &&
          hasSyntheticFpfId(first)) ||
        (isPlayed(first) &&
          isScheduled(second) &&
          hasSyntheticFpfId(second));

      if (
        first.source !== "fpf" ||
        second.source !== "fpf" ||
        !validPair
      ) {
        continue;
      }

      const firstTime = firstDate.toISOString().slice(11, 19);
      const secondTime = secondDate.toISOString().slice(11, 19);
      const sameTime = firstTime === secondTime;

      const priority: "high" | "normal" =
        differenceDays <= 1 && sameTime
          ? "high"
          : "normal";

      candidates.push({
        competitionId: first.competition_id,
        matchIds: [first.id, second.id],
        dates: [
          firstDate.toISOString(),
          secondDate.toISOString()
        ],
        sameTime,
        status: "pending_review",
        priority
      });
    }
  }

  return { candidates };
}