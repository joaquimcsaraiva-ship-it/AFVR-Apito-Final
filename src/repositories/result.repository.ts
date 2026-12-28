import { getMatchSources } from "./match-source.repository";
import { resolveMatch } from "../services/conflict-resolution.service";
import { ResultSource } from "../types/result-source";
import { SOURCE_PRIORITY } from "../services/source-priority.service";
import { saveMatchSource } from "./match-source.repository";
import { hasSyntheticFpfId } from "../services/match-reschedule-audit.service";

import { createHash } from "node:crypto";

import pool from "../config/database";

import type { FpfCompetition, FpfMatch } from "../services/fpf.service";
import type {
  ExternalResultSourceDTO,
  ManualResultDTO,
  ResultUploadDTO
} from "../validators/result.validator";

export interface MatchResult {
  id: number;
  competitionId: number;
  homeTeam: string;
  awayTeam: string;
  phaseName: string | null;
  groupName: string | null;
  playedAt: Date | null;
  venue: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: "scheduled" | "played" | "postponed" | "cancelled";
  source: "manual" | "fpf";
  updatedAt: Date;

  sourceUrl?: string | null;
officialSource?: string | null;
  verificationStatus?: string | null;
  conflictDetected?: boolean;
  conflictReasons?: string[] | null;
}

export interface TeamStanding {
  position: number;
  groupName: string | null;
  team: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

function mapMatch(row: Record<string, unknown>): MatchResult {
  return {
  id: Number(row.id),
  competitionId: Number(row.competition_id),
  homeTeam: String(row.home_team),
awayTeam: String(row.away_team),
phaseName:
  row.phase_name == null
    ? null
    : String(row.phase_name),
groupName:
  row.group_name == null
    ? null
    : String(row.group_name),
  playedAt: row.played_at ? new Date(String(row.played_at)) : null,
  venue: row.venue == null ? null : String(row.venue),
  homeScore: row.home_score == null ? null : Number(row.home_score),
  awayScore: row.away_score == null ? null : Number(row.away_score),
  status: row.status as MatchResult["status"],
  source: row.source as MatchResult["source"],
  updatedAt: new Date(String(row.updated_at)),
  sourceUrl:
    row.source_url == null
      ? null
      : String(row.source_url),
officialSource:
    row.official_source == null
      ? null
      : String(row.official_source),
  verificationStatus:
    row.verification_status == null
      ? null
      : String(row.verification_status),
  conflictDetected: Boolean(row.conflict_detected),
  conflictReasons: Array.isArray(row.conflict_reasons)
    ? (row.conflict_reasons as string[])
    : null
};
}

function normalizeCompetitionName(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function normalizeTeamName(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const matchColumns = `
  id,
  competition_id,
  home_team,
  away_team,
  phase_name,
  group_name,
  played_at,
  venue,
  home_score,
  away_score,
  status,
  source,
  updated_at,
  official_source,
  verification_status,
  conflict_detected,
  conflict_reasons
`;

export async function listByCompetition(
  competitionId: number
): Promise<MatchResult[]> {
  const result = await pool.query(
    `
      SELECT
        m.*,
        ms.source_url
      FROM matches m
      LEFT JOIN match_sources ms
        ON ms.match_id = m.id
       AND ms.source = m.official_source
      WHERE m.competition_id = $1
        AND NOT EXISTS (
          SELECT 1
          FROM match_reconciliations mr
          WHERE mr.synthetic_match_id = m.id
            AND mr.status = 'confirmed'
        )
      ORDER BY
        m.played_at NULLS LAST,
        m.played_at DESC,
        m.home_team ASC
    `,
    [competitionId]
  );

  return result.rows.map(mapMatch);
}
export async function getMatchById(
  matchId: number
): Promise<MatchResult | null> {
  const result = await pool.query(
    `
      SELECT
        m.*,
        ms.source_url
      FROM matches m
      LEFT JOIN match_sources ms
        ON ms.match_id = m.id
       AND ms.source = m.official_source
      WHERE m.id = $1
      LIMIT 1
    `,
    [matchId]
  );

  if (!result.rows.length) {
    return null;
  }

  return mapMatch(result.rows[0]);
}
export async function searchMatches(
  query: string
): Promise<MatchResult[]> {
  const normalizedQuery =
    normalizeTeamName(query);

  if (!normalizedQuery) {
    return [];
  }

  const result = await pool.query(
    `
    SELECT ${matchColumns}
    FROM matches m
    WHERE NOT EXISTS (
      SELECT 1
      FROM match_reconciliations mr
      WHERE mr.synthetic_match_id = m.id
        AND mr.status = 'confirmed'
    )
    ORDER BY m.played_at DESC
    LIMIT 5000
    `
  );

  return result.rows
    .filter((row: Record<string, unknown>) => {
      const homeTeam =
        normalizeTeamName(String(row.home_team ?? ""));

      const awayTeam =
        normalizeTeamName(String(row.away_team ?? ""));

      return (
        homeTeam.includes(normalizedQuery) ||
        awayTeam.includes(normalizedQuery)
      );
    })
    .slice(0, 500)
    .map(mapMatch);
}

export async function listConflicts() {
  const result = await pool.query(
    `
 SELECT
  id,
  competition_id,
  home_team,
  away_team,
  played_at,
  home_score,
  away_score,
  status,
  source,
  official_source,
  verification_status,
  conflict_detected,
  conflict_reasons
FROM matches
      WHERE conflict_detected = TRUE
      ORDER BY played_at DESC NULLS LAST
    `
  );

  return result.rows;
}
export async function getConflictDetails(
  matchId: number
) {
  const match = await pool.query(
    `
SELECT
  id,
  home_team,
  away_team,
  official_source,
  verification_status,
  conflict_detected,
  conflict_reasons
FROM matches
      WHERE id = $1
    `,
    [matchId]
  );

  if (!match.rowCount) {
    return null;
  }

  const sources =
    await getMatchSources(matchId);

  return {
    ...match.rows[0],
    sources
  };
}
export async function standingsByCompetition(competitionId: number): Promise<TeamStanding[]> {
  const result = await pool.query<{
    home_team: string;
    away_team: string;
    group_name: string | null;
    home_score: number | null;
    away_score: number | null;
    status: string;
  }>(
    `SELECT m.home_team, m.away_team, m.group_name, m.home_score, m.away_score, m.status
     FROM matches m
     JOIN competitions c ON c.id = m.competition_id
     WHERE m.competition_id = $1
       AND m.status IN ('scheduled', 'played')
       AND c.competition_format IN ('league', 'group_knockout')
     `,
    [competitionId]
  );

  const teams = new Map<string, Omit<TeamStanding, "position">>();
  const getTeam = (name: string, groupName: string | null): Omit<TeamStanding, "position"> => {
    const key = `${groupName ?? ""}\u0000${name}`;
    let team = teams.get(key);
    if (!team) {
      team = { groupName, team: name, played: 0, wins: 0, draws: 0, losses: 0,
        goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0 };
      teams.set(key, team);
    }
    return team;
  };

  for (const match of result.rows) {
    const home = getTeam(match.home_team, match.group_name);
    const away = getTeam(match.away_team, match.group_name);
    if (match.status !== "played" || match.home_score == null || match.away_score == null) continue;
    home.played++;
    away.played++;
    home.goalsFor += match.home_score;
    home.goalsAgainst += match.away_score;
    away.goalsFor += match.away_score;
    away.goalsAgainst += match.home_score;
    if (match.home_score > match.away_score) {
      home.wins++; home.points += 3; away.losses++;
    } else if (match.home_score < match.away_score) {
      away.wins++; away.points += 3; home.losses++;
    } else {
      home.draws++; away.draws++; home.points++; away.points++;
    }
  }

  const groupOrder = (groupName: string | null): number => {
    const group = groupName?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() ?? "";
    const zones = ["zona centro", "zona norte", "zona sul"];
    const zoneIndex = zones.indexOf(group.replace(/[-]+/g, " ").replace(/\s+/g, " ").trim());
    return zoneIndex >= 0 ? zoneIndex : zones.length;
  };
  const sorted = [...teams.values()]
    .map((team) => ({ ...team, goalDifference: team.goalsFor - team.goalsAgainst }))
    .sort((a, b) => groupOrder(a.groupName) - groupOrder(b.groupName) ||
      (a.groupName ?? "").localeCompare(b.groupName ?? "", "pt-PT") ||
      b.points - a.points || b.goalDifference - a.goalDifference ||
      b.goalsFor - a.goalsFor || a.team.localeCompare(b.team, "pt-PT"));

  let previousGroup: string | null | undefined;
  let previousStanding: typeof sorted[number] | undefined;
  let position = 0;
  let groupIndex = 0;
  return sorted.map((team) => {
    const sameGroup = team.groupName === previousGroup;
    const sameRecord = previousStanding && team.points === previousStanding.points &&
      team.goalDifference === previousStanding.goalDifference &&
      team.goalsFor === previousStanding.goalsFor && team.goalsAgainst === previousStanding.goalsAgainst;
    if (!sameGroup) {
      position = 1;
      groupIndex = 1;
    } else {
      groupIndex++;
      if (!sameRecord) position = groupIndex;
    }
    previousGroup = team.groupName;
    previousStanding = team;
    return { ...team, position };
  });
}

export async function saveManualResults(input: ResultUploadDTO): Promise<MatchResult[]> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const competition = await client.query(
      "SELECT id FROM competitions WHERE id = $1 FOR SHARE",
      [input.competitionId]
    );
    if (!competition.rowCount) throw new Error("A competição selecionada não existe.");

    const saved: MatchResult[] = [];
    for (const match of input.matches) {
      if (match.playedAt) {
        const officialCandidates = await client.query(
          `SELECT ${matchColumns}
           FROM matches
           WHERE competition_id = $1
             AND source = 'fpf'
             AND DATE(played_at) = DATE($2::timestamptz)
           FOR SHARE`,
          [
            input.competitionId,
            match.playedAt
          ]
        );

        const officialMatch = officialCandidates.rows.find(
          (row: Record<string, unknown>) =>
            normalizeTeamName(String(row.home_team)) ===
              normalizeTeamName(match.homeTeam) &&
            normalizeTeamName(String(row.away_team)) ===
              normalizeTeamName(match.awayTeam)
        );

        if (officialMatch) {
          const officialMatchId =
            Number(officialMatch.id);

          await saveMatchSource(
            client,
            officialMatchId,
            ResultSource.MANUAL,
            SOURCE_PRIORITY.manual,
            null,
            match.homeScore ?? null,
            match.awayScore ?? null
          );

          const resolution =
            await resolveMatch(
              officialMatchId,
              client
            );

          const resolvedScoresPresent =
            resolution?.homeScore != null &&
            resolution?.awayScore != null;

          const updatedOfficialMatch =
            await client.query(
              `
                UPDATE matches
                SET
                  venue = COALESCE($2, venue),
                  home_score = $3,
                  away_score = $4,
                  status = $5,
                  source = COALESCE($6, source),
                  official_source = $6,
                  verification_status = $7,
                  conflict_detected = $8,
                  conflict_reasons = $9,
                  updated_at = NOW()
                WHERE id = $1
                RETURNING ${matchColumns}
              `,
              [
                officialMatchId,
                match.venue ?? null,
                resolution?.homeScore ?? null,
                resolution?.awayScore ?? null,
                resolvedScoresPresent
                  ? "played"
                  : officialMatch.status,
                resolution?.officialSource ?? null,
                resolution?.conflictDetected
                  ? "conflict"
                  : ["fpf", "afvr"].includes(
                      resolution?.officialSource ?? ""
                    )
                    ? "official"
                    : "pending",

                resolution?.conflictDetected ?? false,
                JSON.stringify(
                  resolution?.reasons ?? []
                )
              ]
            );

          saved.push(
            mapMatch(
              updatedOfficialMatch.rows[0] as
                Record<string, unknown>
            )
          );

          continue;
        }
      }

      const stableKey = [
        input.competitionId,
        match.homeTeam.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
        match.awayTeam.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
        match.playedAt ?? ""
      ].join("|");
      const externalId = `manual:${createHash("sha256").update(stableKey).digest("hex")}`;
      const scoresPresent = match.homeScore != null && match.awayScore != null;
      const result = await client.query(
        `INSERT INTO matches (
           competition_id, external_id, home_team, away_team, played_at, venue,
           home_score, away_score, status, source
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'manual')
         ON CONFLICT (external_id) DO UPDATE SET
           home_team = EXCLUDED.home_team,
           away_team = EXCLUDED.away_team,
           played_at = EXCLUDED.played_at,
           venue = EXCLUDED.venue,
           home_score = EXCLUDED.home_score,
           away_score = EXCLUDED.away_score,
           status = EXCLUDED.status,
           updated_at = NOW()
         RETURNING ${matchColumns}`,
        [input.competitionId, externalId, match.homeTeam, match.awayTeam,
          match.playedAt ?? null, match.venue ?? null, match.homeScore ?? null,
          match.awayScore ?? null, scoresPresent ? "played" : "scheduled"]
      );
      const savedMatch =
  mapMatch(
    result.rows[0] as Record<string, unknown>
  );

await saveMatchSource(
  client,
  savedMatch.id,
  ResultSource.MANUAL,
  SOURCE_PRIORITY.manual,
  null,
  savedMatch.homeScore,
  savedMatch.awayScore
);
const resolution =
  await resolveMatch(savedMatch.id, client);

console.log(
  "Resolution:",
  resolution
);
if (resolution) {
  await client.query(
    `
      UPDATE matches
SET
  official_source = $2,
  home_score = $3,
  away_score = $4,
  source = $5,
  verification_status = $6,
  conflict_detected = $7,
  conflict_reasons = $8
WHERE id = $1
    `,
    [
  savedMatch.id,
  resolution.officialSource,
  resolution.homeScore,
  resolution.awayScore,
  resolution.officialSource,

  resolution.conflictDetected
    ? "conflict"
    : ["fpf", "afvr"].includes(
        resolution.officialSource ?? ""
      )
      ? "official"
      : "pending",

  resolution.conflictDetected,

  JSON.stringify(resolution.reasons)
]
  );
}
saved.push(savedMatch);

}

await client.query("COMMIT");
return saved;

  } catch (error) {
  await client.query("ROLLBACK");

  console.error(
    "SYNC_EXTERNAL_RESULTS_ERROR",
    error
  );

  throw error;
} finally {
  client.release();
}
}
export async function saveExternalResultSource(
  input: ExternalResultSourceDTO
): Promise<MatchResult> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingMatch = await client.query(
      `
        SELECT ${matchColumns}
        FROM matches
        WHERE id = $1
        FOR UPDATE
      `,
      [input.matchId]
    );

    if (!existingMatch.rowCount) {
      throw new Error("O jogo selecionado não existe.");
    }

    const match = mapMatch(
      existingMatch.rows[0] as Record<string, unknown>
    );
    const source =
      input.source as ResultSource;

    const sourcePriority =
      SOURCE_PRIORITY[input.source];

    await saveMatchSource(
      client,
      input.matchId,
      source,
      sourcePriority,
      input.sourceUrl,
      input.homeScore,
      input.awayScore,
      input.verified
    );
    const resolution =
      await resolveMatch(
        input.matchId,
        client
      );
    let savedMatch = match;

    if (
      input.verified &&
      resolution?.homeScore != null &&
      resolution.awayScore != null
    ) {
      const verificationStatus =
        resolution.conflictDetected
          ? "conflict"
          : resolution.officialSource === ResultSource.FPF ||
              resolution.officialSource === ResultSource.AFVR
            ? "official"
            : "pending";

      const updatedMatch = await client.query(
        `
          UPDATE matches
          SET
            home_score = $2,
            away_score = $3,
            status = 'played',
            source = 'manual',
            official_source = $4,
            verification_status = $5,
            conflict_detected = $6,
            conflict_reasons = $7,
            updated_at = NOW()
          WHERE id = $1
          RETURNING ${matchColumns}
        `,
        [
          input.matchId,
          resolution.homeScore,
          resolution.awayScore,
          resolution.officialSource,
          verificationStatus,
          resolution.conflictDetected,
          JSON.stringify(resolution.reasons)
        ]
      );

      savedMatch = mapMatch(
        updatedMatch.rows[0] as Record<string, unknown>
      );
    }
    await client.query("COMMIT");

    return savedMatch;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function syncExternalResults(
  associationId: number,
  competition: FpfCompetition,
  matches: FpfMatch[],
  source: ResultSource,
  sourcePriority: number
): Promise<{ localCompetitionId: number; saved: number }> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const possibleCompetitions = await client.query<{ id: number; name: string; fpf_competition_id: number | null }>(
      `SELECT id, name, fpf_competition_id
       FROM competitions
       WHERE fpf_competition_id = $1 OR (season = $2 AND sport = $3)
       FOR UPDATE`,
      [competition.fpfCompetitionId, competition.season, competition.sport]
    );
    const existing = possibleCompetitions.rows.find((row) =>
      Number(row.fpf_competition_id) === competition.fpfCompetitionId ||
      normalizeCompetitionName(row.name) === normalizeCompetitionName(competition.name)
    );
    let localCompetitionId: number;
    if (existing) {
      localCompetitionId = Number(existing.id);
      await client.query(
        `UPDATE competitions
         SET name = $1, season = $2, sport = $3, active = TRUE,
             fpf_competition_id = $4, fpf_season_id = $5,
             fpf_association_id = $6, updated_at = NOW()
         WHERE id = $7`,
        [competition.name, competition.season, competition.sport,
          competition.fpfCompetitionId, competition.seasonId, associationId, localCompetitionId]
      );
    } else {
      const competitionResult = await client.query<{ id: number }>(
        `INSERT INTO competitions (
           name, season, sport, active, fpf_competition_id, fpf_season_id, fpf_association_id
         ) VALUES ($1, $2, $3, TRUE, $4, $5, $6)
         RETURNING id`,
        [competition.name, competition.season, competition.sport,
          competition.fpfCompetitionId, competition.seasonId, associationId]
      );
      localCompetitionId = Number(competitionResult.rows[0]!.id);
    }

    const manualCandidates = await client.query<{
      id: number;
      home_team: string;
      away_team: string;
      played_at: Date;
      status: string;
      home_score: number | null;
      away_score: number | null;
    }>(
      `SELECT
         id,
         home_team,
         away_team,
         played_at,
         status,
         home_score,
         away_score
       FROM matches
       WHERE competition_id = $1
         AND source = 'manual'
         AND played_at IS NOT NULL
       FOR UPDATE`,
      [localCompetitionId]
    );


const placeholderCandidates =
  await client.query<{ id: number }>(
    `SELECT id
     FROM matches
     WHERE competition_id = $1
       AND source = 'fpf'
       AND status = 'scheduled'
       AND home_score IS NULL
       AND away_score IS NULL
       AND home_team = '1º ENCONTRO -'
       AND away_team = 'Jogos'
     ORDER BY id
     FOR UPDATE`,
    [localCompetitionId]
  );

for (const match of matches) {
  const externalId =
    `fpf:${match.fpfMatchId}`;

  const matchDay =
    match.playedAt?.slice(0, 10);

  const manualIndex =
    manualCandidates.rows.findIndex(row =>
      normalizeTeamName(row.home_team) ===
        normalizeTeamName(match.homeTeam) &&
      normalizeTeamName(row.away_team) ===
        normalizeTeamName(match.awayTeam) &&
      row.played_at
        .toISOString()
        .slice(0, 10) === matchDay
    );

  if (manualIndex >= 0) {
    console.log(
      "RECONCILE_MANUAL_WITH_OFFICIAL",
      externalId,
      match.homeTeam,
      "vs",
      match.awayTeam
    );

    const [manualMatch] =
      manualCandidates.rows.splice(
        manualIndex,
        1
      );
    const preserveManualResult =
      manualMatch!.status === "played" &&
      manualMatch!.home_score !== null &&
      manualMatch!.away_score !== null &&
      (match.homeScore === null ||
       match.awayScore === null);

    if (preserveManualResult) {
      console.warn(
        "SKIPPED_MANUAL_RESULT_REGRESSION",
        {
          externalId,
          matchId: manualMatch!.id,
          existingStatus: manualMatch!.status,
          incomingStatus: match.status
        }
      );

      continue;
    }
    const occupiedId =
      await client.query(
        `SELECT id
         FROM matches
         WHERE external_id = $1
           AND id <> $2`,
        [
          externalId,
          manualMatch!.id
        ]
      );

    if (!occupiedId.rowCount) {
      await saveMatchSource(
        client,
        manualMatch!.id,
        source,
        sourcePriority,
        source === ResultSource.FPF
          ? match.detailsUrl ?? null
          : null,
        match.homeScore,
        match.awayScore
      );

      await client.query(
        `UPDATE matches
 SET
   external_id = $1,
   home_team = $2,
   away_team = $3,
   group_name = $4,
   phase_name = COALESCE($5, phase_name),
   played_at = $6,
   venue = $7,
   home_score = $8,
   away_score = $9,
   status = $10,
   source = $11,
   official_source = $11,
   verification_status = 'official',
   conflict_detected = FALSE,
   conflict_reasons = NULL,
   updated_at = NOW()
 WHERE id = $12`,
        [
  externalId,
  match.homeTeam,
  match.awayTeam,
  match.groupName,
  match.phaseName,
  match.playedAt,
  match.venue,
  match.homeScore,
  match.awayScore,
  match.status,
  source,
  manualMatch!.id
]
      );

      await client.query(
        `
          DELETE FROM matches
          WHERE competition_id = $1
            AND id <> $2
            AND source = 'fpf'
            AND external_id IS NULL
            AND status = 'scheduled'
            AND home_score IS NULL
            AND away_score IS NULL
            AND LOWER(home_team) = LOWER($3)
            AND LOWER(away_team) = LOWER($4)
            AND DATE(played_at) = DATE($5::timestamptz)
AND NOT EXISTS (
  SELECT 1
  FROM match_events
  WHERE match_events.match_id = matches.id
)
AND NOT EXISTS (
  SELECT 1
  FROM match_players
  WHERE match_players.match_id = matches.id
)
AND NOT EXISTS (
  SELECT 1
  FROM match_sources
  WHERE match_sources.match_id = matches.id
)
        `,
        [
          localCompetitionId,
          manualMatch!.id,
          match.homeTeam,
          match.awayTeam,
          match.playedAt
        ]
      );

      continue;

    }
  }

  const existingByExternalId = await client.query<{
    id: number;
    status: string;
    home_score: number | null;
    away_score: number | null;
  }>(
    `
      SELECT
        id,
        status,
        home_score,
        away_score
      FROM matches
      WHERE external_id = $1
      LIMIT 1
      FOR UPDATE
    `,
    [externalId]
  );
if (existingByExternalId.rowCount) {
  const existingFpfMatch =
    existingByExternalId.rows[0];
  // Identificar jogos sinteticos agendados potencialmente duplicados.
  // Esta fase e apenas de leitura: nao altera nem elimina registos.
  if (
    source === ResultSource.FPF &&
    match.status === "played" &&
    match.homeScore !== null &&
    match.awayScore !== null &&
    match.playedAt
  ) {
    const syntheticCandidates = await client.query<{
      id: number;
      competition_id: number;
      external_id: string | null;
      home_team: string;
      away_team: string;
      played_at: Date;
      status: string;
      home_score: number | null;
      away_score: number | null;
      source: string;
      fpf_competition_id: number;
    }>(
      `
        SELECT
          m.id,
          m.competition_id,
          m.external_id,
          m.home_team,
          m.away_team,
          m.played_at,
          m.status,
          m.home_score,
          m.away_score,
          m.source,
          c.fpf_competition_id
        FROM matches m
        JOIN competitions c ON c.id = m.competition_id
        WHERE m.competition_id = $1
          AND m.id <> $2
          AND m.source = 'fpf'
          AND m.status = 'scheduled'
          AND m.home_score IS NULL
          AND m.away_score IS NULL
          AND m.played_at BETWEEN
              $3::timestamptz - INTERVAL '7 days'
              AND
              $3::timestamptz + INTERVAL '7 days'
        FOR UPDATE OF m
      `,
      [
        localCompetitionId,
        existingFpfMatch.id,
        match.playedAt
      ]
    );

    const matchingCandidates = syntheticCandidates.rows.filter(
      (candidate) =>
        normalizeTeamName(candidate.home_team) ===
          normalizeTeamName(match.homeTeam) &&
        normalizeTeamName(candidate.away_team) ===
          normalizeTeamName(match.awayTeam) &&
        hasSyntheticFpfId({
          ...candidate,
          played_at: new Date(candidate.played_at).toISOString()
        })
    );

    if (matchingCandidates.length === 1) {
      const syntheticId = matchingCandidates[0]!.id;

      const dependencies = await client.query<{
        events: string;
        players: string;
        sources: string;
      }>(
        `
          SELECT
            (SELECT COUNT(*) FROM match_events WHERE match_id = $1) AS events,
            (SELECT COUNT(*) FROM match_players WHERE match_id = $1) AS players,
            (SELECT COUNT(*) FROM match_sources WHERE match_id = $1) AS sources
        `,
        [syntheticId]
      );

      const dependencyCounts = dependencies.rows[0];

      console.warn("FPF_SYNTHETIC_DUPLICATE_DEPENDENCIES", {
        syntheticMatchId: syntheticId,
        events: Number(dependencyCounts?.events ?? 0),
        players: Number(dependencyCounts?.players ?? 0),
        sources: Number(dependencyCounts?.sources ?? 0)
      });
      console.warn("FPF_SYNTHETIC_DUPLICATE_CANDIDATE", {
        officialMatchId: existingFpfMatch.id,
        syntheticMatchId: matchingCandidates[0]!.id,
        externalId
      });
      const eventsCount = Number(dependencyCounts?.events ?? 0);
      const playersCount = Number(dependencyCounts?.players ?? 0);

      if (
        eventsCount === 0 &&
        playersCount === 0 &&
        existingFpfMatch.status === "played" &&
        existingFpfMatch.home_score !== null &&
        existingFpfMatch.away_score !== null
      ) {
        await client.query(
          `
            INSERT INTO match_reconciliations (
              synthetic_match_id,
              official_match_id,
              synthetic_external_id,
              reason,
              status
            )
            VALUES ($1, $2, $3, 'fpf_reschedule', 'pending_review')
            ON CONFLICT (synthetic_match_id) DO NOTHING
          `,
          [
            syntheticId,
            existingFpfMatch.id,
            matchingCandidates[0]!.external_id
          ]
        );

        console.warn("FPF_RECONCILIATION_PENDING_REVIEW", {
          syntheticMatchId: syntheticId,
          officialMatchId: existingFpfMatch.id
        });
      }
    }
  }

  const preservePlayedResult =
    existingFpfMatch.status === "played" &&
    existingFpfMatch.home_score !== null &&
    existingFpfMatch.away_score !== null &&
    match.status === "scheduled" &&
    match.homeScore === null &&
    match.awayScore === null;

  if (preservePlayedResult) {
    console.warn(
      "SKIPPED_FPF_RESULT_REGRESSION",
      {
        externalId,
        matchId: existingFpfMatch.id,
        existingStatus: existingFpfMatch.status,
        incomingStatus: match.status
      }
    );

    continue;
  }
  console.error(
    "EXISTING_FPF_MATCH",
    {
      externalId,
      matchId: existingByExternalId.rows[0].id,
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      playedAt: match.playedAt
    }
  );
const scheduledMatchByTeams = await client.query<{
  id: number;
}>(
  `
    SELECT id
    FROM matches
    WHERE competition_id = $1
      AND source = 'fpf'
      AND status = 'scheduled'
      AND home_score IS NULL
      AND away_score IS NULL
      AND LOWER(home_team) = LOWER($2)
      AND LOWER(away_team) = LOWER($3)
      AND DATE(played_at) = DATE($4::timestamptz)
    ORDER BY id DESC
    LIMIT 1
    FOR UPDATE
  `,
  [
    localCompetitionId,
    match.homeTeam,
    match.awayTeam,
    match.playedAt
  ]
);

if (
  match.status === "scheduled" &&
  scheduledMatchByTeams.rowCount &&
  scheduledMatchByTeams.rows[0].id !==
    existingByExternalId.rows[0].id
) {
  await client.query(
    `
      DELETE FROM matches
      WHERE id = $1
        AND source = 'fpf'
        AND external_id IS NULL
        AND status = 'scheduled'
        AND home_score IS NULL
        AND away_score IS NULL
        AND NOT EXISTS (
          SELECT 1
          FROM match_events
          WHERE match_events.match_id = matches.id
        )
        AND NOT EXISTS (
          SELECT 1
          FROM match_players
          WHERE match_players.match_id = matches.id
        )
        AND NOT EXISTS (
          SELECT 1
          FROM match_sources
          WHERE match_sources.match_id = matches.id
        )
    `,
    [
      scheduledMatchByTeams.rows[0].id
    ]
  );
}
if (
  match.status === "played" &&
  scheduledMatchByTeams.rowCount
) {

  const existingExternalId = await client.query(
    `
      SELECT id
      FROM matches
      WHERE external_id = $1
    `,
    [externalId]
  );

  if (
    existingExternalId.rowCount &&
    existingExternalId.rows[0].id !==
      scheduledMatchByTeams.rows[0].id
  ) {

    console.warn(
      "SKIPPED_DUPLICATE_EXTERNAL_ID",
      {
        externalId,
        existingId:
          existingExternalId.rows[0].id,
        targetId:
          scheduledMatchByTeams.rows[0].id
      }
    );
    await client.query(
      `
        UPDATE matches
        SET
          phase_name = COALESCE($2, phase_name),
          updated_at = NOW()
        WHERE id = $1
          AND source = 'fpf'
      `,
      [
        existingExternalId.rows[0].id,
        match.phaseName
      ]
    );
    await client.query(
      `
        DELETE FROM matches
        WHERE id = $1
          AND source = 'fpf'
          AND external_id IS NULL
          AND status = 'scheduled'
          AND home_score IS NULL
          AND away_score IS NULL
          AND NOT EXISTS (
            SELECT 1
            FROM match_events
            WHERE match_events.match_id = matches.id
          )
          AND NOT EXISTS (
            SELECT 1
            FROM match_players
            WHERE match_players.match_id = matches.id
          )
          AND NOT EXISTS (
            SELECT 1
            FROM match_sources
            WHERE match_sources.match_id = matches.id
          )
      `,
      [
        scheduledMatchByTeams.rows[0].id
      ]
    );
    continue;
  }

  await client.query(
    `
      UPDATE matches
SET
  external_id = $1,
  group_name = $2,
  phase_name = COALESCE($3, phase_name),
  played_at = $4,
  venue = $5,
  home_score = $6,
  away_score = $7,
  status = $8,
  updated_at = NOW()
WHERE id = $9
    `,
    [
  externalId,
  match.groupName,
  match.phaseName,
  match.playedAt,
  match.venue,
  match.homeScore,
  match.awayScore,
  match.status,
  scheduledMatchByTeams.rows[0].id
]
  );
  await saveMatchSource(
    client,
    scheduledMatchByTeams.rows[0].id,
    source,
    sourcePriority,
    source === ResultSource.FPF
      ? match.detailsUrl ?? null
      : null,
    match.homeScore,
    match.awayScore
  );
  continue;
}
  const duplicateExternalId = await client.query(
    `
      SELECT id
      FROM matches
      WHERE external_id = $1
        AND id <> $2
    `,
    [
      externalId,
      existingByExternalId.rows[0].id
    ]
  );

  if ((duplicateExternalId.rowCount ?? 0) > 0) {
    console.warn(
      "SKIPPED_DUPLICATE_EXTERNAL_ID",
      externalId,
      match.homeTeam,
      match.awayTeam
    );

    continue;
  }

  await client.query(
    `
      UPDATE matches
SET
  external_id = $1,
  group_name = $2,
  phase_name = COALESCE($3, phase_name),
  played_at = $4,
  venue = $5,
  home_score = $6,
  away_score = $7,
  status = $8,
  updated_at = NOW()
WHERE id = $9
    `,
    [
  externalId,
  match.groupName,
  match.phaseName,
  match.playedAt,
  match.venue,
  match.homeScore,
  match.awayScore,
  match.status,
  existingByExternalId.rows[0].id
]
  );

  await saveMatchSource(
    client,
    existingByExternalId.rows[0].id,
    source,
    sourcePriority,
    source === ResultSource.FPF
      ? match.detailsUrl ?? null
      : null,
    match.homeScore,
    match.awayScore
  );
  continue;
}
const scheduledFpfMatch = await client.query<{
  id: number;
}>(
  `
    SELECT id
    FROM matches
    WHERE competition_id = $1
      AND source = 'fpf'
      AND status = 'scheduled'
      AND home_score IS NULL
      AND away_score IS NULL
      AND LOWER(home_team) = LOWER($2)
      AND LOWER(away_team) = LOWER($3)
      AND DATE(played_at) = DATE($4::timestamptz)
      AND (external_id IS NULL OR external_id = $5)
    ORDER BY
      ABS(
        EXTRACT(
          EPOCH FROM (
            played_at - $4::timestamptz
          )
        )
      ),
      id DESC
    LIMIT 1
    FOR UPDATE
  `,
  [
  localCompetitionId,
  match.homeTeam,
  match.awayTeam,
  match.playedAt,
  externalId
]
);

if (scheduledFpfMatch.rowCount && scheduledFpfMatch.rows[0]) {

  const existingExternalId = await client.query(
    `
    SELECT id
    FROM matches
    WHERE external_id = $1
      AND id <> $2
    `,
    [
      externalId,
      scheduledFpfMatch.rows[0].id
    ]
  );

  if ((existingExternalId.rowCount ?? 0) > 0) {
    console.warn(
      "SKIPPED_DUPLICATE_EXTERNAL_ID",
      externalId,
      match.homeTeam,
      match.awayTeam
    );

    continue;
  }
}
if (scheduledFpfMatch.rowCount) {

  console.error(
    "EXISTING_FPF_MATCH",
    {
      externalId,
      matchId: scheduledFpfMatch.rows[0].id,
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      playedAt: match.playedAt
    }
  );
  await client.query(
    `
      UPDATE matches
SET
  external_id = $1,
  group_name = $2,
  phase_name = COALESCE($3, phase_name),
  played_at = $4,
  venue = $5,
  home_score = $6,
  away_score = $7,
  status = $8,
  updated_at = NOW()
WHERE id = $9
    `,
    [
  externalId,
  match.groupName,
  match.phaseName,
  match.playedAt,
  match.venue,
  match.homeScore,
  match.awayScore,
  match.status,
  scheduledFpfMatch.rows[0].id
]
  );

  await saveMatchSource(
    client,
    scheduledFpfMatch.rows[0].id,
    source,
    sourcePriority,
    source === ResultSource.FPF
      ? match.detailsUrl ?? null
      : null,
    match.homeScore,
    match.awayScore
  );

  continue;
}      
const placeholder = placeholderCandidates.rows.shift();
const duplicatePlaceholder = await client.query(
  `
    SELECT id
    FROM matches
    WHERE external_id = $1
  `,
  [externalId]
);

if ((duplicatePlaceholder.rowCount ?? 0) > 0) {
  console.warn(
    "SKIPPED_DUPLICATE_EXTERNAL_ID_PLACEHOLDER",
    externalId,
    match.homeTeam,
    match.awayTeam
  );

  continue;
} 
if (placeholder) {

  const existingExternalId = await client.query(
    `
      SELECT id
      FROM matches
      WHERE external_id = $1
        AND id <> $2
    `,
    [
      externalId,
      placeholder.id
    ]
  );

  if ((existingExternalId.rowCount ?? 0) > 0) {
    console.warn(
      "SKIPPED_DUPLICATE_EXTERNAL_ID_PLACEHOLDER",
      externalId,
      match.homeTeam,
      match.awayTeam
    );

    continue;
  }

  try {
     await client.query(
      `UPDATE matches SET external_id = $1,
         home_team = $2,
         away_team = $3,
         group_name = $4,
         phase_name = COALESCE($5, phase_name),
         played_at = $6,
         venue = $7,
         home_score = $8,
         away_score = $9,
         status = $10,
         updated_at = NOW()
       WHERE id = $11`,
      [
        externalId,
        match.homeTeam,
        match.awayTeam,
        match.groupName,
        match.phaseName,
        match.playedAt,
        match.venue,
        match.homeScore,
        match.awayScore,
        match.status,
        placeholder.id
      ]
    );
  } catch (error) {
    console.error(
      "CONFLICT",
      {
        externalId,
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        playedAt: match.playedAt,
        placeholderId: placeholder.id
      }
    );
    throw error;
  }

  await saveMatchSource(
    client,
    placeholder.id,
    source,
    sourcePriority,
    source === ResultSource.FPF
      ? match.detailsUrl ?? null
      : null,
    match.homeScore,
    match.awayScore
  );
  continue;
}

       const savedResult = await client.query(
        `INSERT INTO matches (
           competition_id,
           external_id,
           home_team,
           away_team,
           group_name,
           phase_name,
           played_at,
           venue,
           home_score,
           away_score,
           status,
           source
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, 'fpf'
         )
         ON CONFLICT (external_id) DO UPDATE SET
           competition_id = EXCLUDED.competition_id,
           home_team = EXCLUDED.home_team,
           away_team = EXCLUDED.away_team,
           group_name = EXCLUDED.group_name,
           phase_name = COALESCE(
             EXCLUDED.phase_name,
             matches.phase_name
           ),
           played_at = EXCLUDED.played_at,
           venue = EXCLUDED.venue,
           home_score = EXCLUDED.home_score,
           away_score = EXCLUDED.away_score,
           status = EXCLUDED.status,
           updated_at = NOW()
         RETURNING id`,
        [
          localCompetitionId,
          externalId,
          match.homeTeam,
          match.awayTeam,
          match.groupName,
          match.phaseName,
          match.playedAt,
          match.venue,
          match.homeScore,
          match.awayScore,
          match.status
        ]
      );
const matchId = Number(
  savedResult.rows[0]?.id
);

await saveMatchSource(
  client,
  matchId,
  source,
  sourcePriority,
  source === ResultSource.FPF
    ? match.detailsUrl ?? null
    : null,
  match.homeScore,
  match.awayScore
);

const resolution =
  await resolveMatch(matchId, client);

console.log(
  "Resolution:",
  resolution
);

if (resolution) {
  await client.query(
    `
      UPDATE matches
SET
  official_source = $2,
  home_score = $3,
  away_score = $4,
  source = $5,
  verification_status = $6,
  conflict_detected = $7,
  conflict_reasons = $8
WHERE id = $1
    `,
    [
  matchId,

  resolution.officialSource,
  resolution.homeScore,
  resolution.awayScore,
  resolution.officialSource,

  resolution.conflictDetected
    ? "conflict"
    : "official",

  resolution.conflictDetected,
  JSON.stringify(resolution.reasons)
]
  );
}
    }
    await client.query("COMMIT");
    return { localCompetitionId, saved: matches.length };
  } catch (error) {
  await client.query("ROLLBACK");

  console.error(
    "SYNC_EXTERNAL_RESULTS_ERROR",
    error
  );

  throw error;
} finally {
  client.release();
}
}
export async function removePlaceholderMatches(
  localCompetitionId: number
): Promise<void> {
  await pool.query(`
    DELETE FROM matches
    WHERE competition_id = $1
      AND source = 'fpf'
      AND status = 'scheduled'
      AND home_score IS NULL
      AND away_score IS NULL
      AND (
        LOWER(home_team) LIKE '%iniciado%'
        OR LOWER(away_team) LIKE '%iniciado%'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM match_events
        WHERE match_events.match_id = matches.id
      )
      AND NOT EXISTS (
        SELECT 1
        FROM match_players
        WHERE match_players.match_id = matches.id
      )
      AND NOT EXISTS (
        SELECT 1
        FROM match_sources
        WHERE match_sources.match_id = matches.id
      )
  `, [localCompetitionId]);
}
export async function syncAfvrResults(
  associationId: number,
  competition: FpfCompetition,
  matches: FpfMatch[]
): Promise<{ localCompetitionId: number; saved: number }> {

  const result = await syncExternalResults(
    associationId,
    competition,
    matches,
    ResultSource.AFVR,
    SOURCE_PRIORITY.afvr
  );

  await removePlaceholderMatches(result.localCompetitionId);
// await removeDuplicateMatches();

  return result;
}

export async function syncFpfResults(
  associationId: number,
  competition: FpfCompetition,
  matches: FpfMatch[]
): Promise<{ localCompetitionId: number; saved: number }> {

  const result = await syncExternalResults(
    associationId,
    competition,
    matches,
    ResultSource.FPF,
    SOURCE_PRIORITY.fpf
  );

  await removePlaceholderMatches(result.localCompetitionId);
// await removeDuplicateMatches();

  return result;
}
export async function getDashboardSummary() {
  const result = await pool.query(`
    SELECT
      m.id,
      m.competition_id,
      c.name AS competition_name,
      c.season AS competition_season,
      m.home_team,
      m.away_team,
      m.phase_name,
      m.group_name,
      m.played_at,
      m.venue,
      m.home_score,
      m.away_score,
      m.status,
      m.source,
      m.conflict_detected,
      m.official_source,
      m.verification_status,
      m.conflict_reasons
    FROM matches m
    JOIN competitions c
      ON c.id = m.competition_id
    WHERE
      m.home_team IS NOT NULL
      AND m.away_team IS NOT NULL
      AND TRIM(m.home_team) <> ''
      AND TRIM(m.away_team) <> ''
      AND LOWER(TRIM(m.home_team)) NOT LIKE '%iniciado%'
      AND LOWER(TRIM(m.away_team)) NOT LIKE '%iniciado%'
      AND LOWER(TRIM(m.home_team)) NOT LIKE '%nao iniciado%'
      AND LOWER(TRIM(m.away_team)) NOT LIKE '%nao iniciado%'
    ORDER BY m.played_at DESC NULLS LAST
    LIMIT 5000
  `);

  return result.rows;
}

export async function listDistinctTeamNames(): Promise<string[]> {
  const result = await pool.query<{ team_name: string }>(
    `
      SELECT DISTINCT TRIM(team_name) AS team_name
      FROM (
        SELECT home_team AS team_name FROM matches
        UNION ALL
        SELECT away_team AS team_name FROM matches
      ) teams
      WHERE team_name IS NOT NULL
        AND TRIM(team_name) <> ''
        AND LOWER(TRIM(team_name)) NOT LIKE '%iniciado%'
        AND LOWER(TRIM(team_name)) NOT LIKE '%nao iniciado%'
      ORDER BY team_name ASC
    `
  );

  return result.rows.map((row) => row.team_name);
}
