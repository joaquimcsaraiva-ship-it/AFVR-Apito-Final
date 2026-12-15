export interface DuplicateAuditMatch {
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

export interface DuplicateAuditGroup {
  key: string;
  competitionId: number;
  day: string;
  homeTeam: string;
  awayTeam: string;
  total: number;
  conflictingScores: boolean;
  matches: Array<{
    id: number;
    externalId: string | null;
    homeTeam: string;
    awayTeam: string;
    score: [
      number | null,
      number | null
    ];
    status: string;
    source: string;
    officialSource: string | null;
    verificationStatus: string | null;
  }>;
}

export interface DuplicateAuditResult {
  matches: number;
  duplicateGroups: number;
  duplicateRows: number;
  groupsWithConflictingScores: number;
  duplicates: DuplicateAuditGroup[];
}

export function normalizeTeamName(
  value: string
): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function auditMatchDuplicates(
  rows: DuplicateAuditMatch[]
): DuplicateAuditResult {
  const groups =
    new Map<string, DuplicateAuditMatch[]>();

  for (const row of rows) {
    if (!row.played_at) {
      continue;
    }

    const day =
      new Date(row.played_at)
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
              const scores = new Set(
          matches
            .filter(
              match =>
                match.home_score !== null &&
                match.away_score !== null
            )
            .map(
              match =>
                `${match.home_score}-${match.away_score}`
            )
        );

        return {
          key,
          competitionId:
            Number(matches[0].competition_id),
          day:
            new Date(matches[0].played_at!)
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
            ] as [number | null, number | null],
            status: match.status,
            source: match.source,
            officialSource:
              match.official_source,
            verificationStatus:
              match.verification_status
          }))
        };
      });

  return {
    matches: rows.length,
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
      ).length,
    duplicates
  };
}