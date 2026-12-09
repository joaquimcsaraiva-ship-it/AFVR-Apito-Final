import {
  auditMatchDuplicates,
  normalizeTeamName,
  type DuplicateAuditMatch,
  type DuplicateAuditResult
} from "./match-duplicate-audit.service";

export type PostSyncAuditStatus =
  | "passed"
  | "warning"
  | "failed";

export type PostSyncAuditIssueCode =
  | "missing_home_team"
  | "missing_away_team"
  | "same_team"
  | "invalid_played_at"
  | "partial_score"
  | "invalid_home_score"
  | "invalid_away_score"
  | "invalid_competition_id";

export interface PostSyncAuditIssue {
  code: PostSyncAuditIssueCode;
  matchId: number;
  competitionId: number;
  message: string;
}

export interface PostSyncAuditResult {
  status: PostSyncAuditStatus;
  matchesChecked: number;

  duplicates: {
    groups: number;
    rows: number;
    conflictingScores: number;
  };

  integrity: {
    issues: number;
  };

  issues: PostSyncAuditIssue[];

  duplicateAudit: DuplicateAuditResult;
}

export function runPostSyncAudit(
  matches: DuplicateAuditMatch[]
): PostSyncAuditResult {
  const issues: PostSyncAuditIssue[] = [];

  const matchesEligibleForDuplicateAudit:
    DuplicateAuditMatch[] = [];

  for (const match of matches) {
    const matchId =
      Number(match.id);

    const competitionId =
      Number(match.competition_id);
    if (
      !Number.isInteger(competitionId) ||
      competitionId <= 0
    ) {
      issues.push({
        code: "invalid_competition_id",
        matchId,
        competitionId,
        message:
          "Identificador da competição inválido."
      });
    }
    const homeTeam =
      match.home_team.trim();

    const awayTeam =
      match.away_team.trim();

    if (!homeTeam) {
      issues.push({
        code: "missing_home_team",
        matchId,
        competitionId,
        message: "Equipa da casa em falta."
      });
    }

    if (!awayTeam) {
      issues.push({
        code: "missing_away_team",
        matchId,
        competitionId,
        message: "Equipa visitante em falta."
      });
    }

    if (
      homeTeam &&
      awayTeam &&
      normalizeTeamName(homeTeam) ===
        normalizeTeamName(awayTeam)
    ) {
      issues.push({
        code: "same_team",
        matchId,
        competitionId,
        message:
          "Equipa da casa e visitante são iguais."
      });
    }

    const playedAt =
      match.played_at
        ? new Date(match.played_at)
        : null;

    const hasValidPlayedAt =
      playedAt !== null &&
      !Number.isNaN(playedAt.getTime());

    if (!hasValidPlayedAt) {
      issues.push({
        code: "invalid_played_at",
        matchId,
        competitionId,
        message: "Data do jogo inválida."
      });
    } else {
      matchesEligibleForDuplicateAudit.push(
        match
      );
    }

    const hasHomeScore =
      match.home_score !== null;

    const hasAwayScore =
      match.away_score !== null;

    if (hasHomeScore !== hasAwayScore) {
      issues.push({
        code: "partial_score",
        matchId,
        competitionId,
        message: "Marcador incompleto."
      });
    }

    if (
      hasHomeScore &&
      (
        !Number.isInteger(match.home_score) ||
        match.home_score! < 0
      )
    ) {
      issues.push({
        code: "invalid_home_score",
        matchId,
        competitionId,
        message:
          "Golos da equipa da casa inválidos."
      });
    }

    if (
      hasAwayScore &&
      (
        !Number.isInteger(match.away_score) ||
        match.away_score! < 0
      )
    ) {
      issues.push({
        code: "invalid_away_score",
        matchId,
        competitionId,
        message:
          "Golos da equipa visitante inválidos."
      });
    }
  }

  const duplicateAudit =
    auditMatchDuplicates(
      matchesEligibleForDuplicateAudit
    );

  const status: PostSyncAuditStatus =
    issues.length > 0 ||
    duplicateAudit.groupsWithConflictingScores > 0
      ? "failed"
      : duplicateAudit.duplicateGroups > 0
        ? "warning"
        : "passed";

  return {
    status,
    matchesChecked: matches.length,

    duplicates: {
      groups: duplicateAudit.duplicateGroups,
      rows: duplicateAudit.duplicateRows,
      conflictingScores:
        duplicateAudit.groupsWithConflictingScores
    },

    integrity: {
      issues: issues.length
    },

    issues,
    duplicateAudit
  };
}