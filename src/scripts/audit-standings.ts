import pool from "../config/database";

export interface AuditRow {
  competition_id: number;
  competition_name: string;
  played_matches: number;
  match_groups: number;
  calculated_rows: number;
  stored_rows: number;
  standings_groups: number;
  divergent_rows: number;
  status: "OK" | "SEM RESULTADOS" | "DIVERGENCIAS";
}

const AUDIT_SQL = `
WITH leagues AS (
  SELECT id, name
  FROM competitions
  WHERE competition_format = 'league'
),
played_matches AS (
  SELECT m.*
  FROM matches m
  JOIN leagues l
    ON l.id = m.competition_id
  WHERE m.home_score IS NOT NULL
    AND m.away_score IS NOT NULL
),
results AS (
  SELECT
    competition_id,
    NULLIF(BTRIM(group_name), '') AS group_name,
    home_team AS team_name,
    1 AS played,
    (home_score > away_score)::int AS wins,
    (home_score = away_score)::int AS draws,
    (home_score < away_score)::int AS losses,
    home_score AS goals_for,
    away_score AS goals_against
  FROM played_matches

  UNION ALL

  SELECT
    competition_id,
    NULLIF(BTRIM(group_name), ''),
    away_team,
    1,
    (away_score > home_score)::int,
    (away_score = home_score)::int,
    (away_score < home_score)::int,
    away_score,
    home_score
  FROM played_matches
),
calculated AS (
  SELECT
    competition_id,
    group_name,
    team_name,
    SUM(played)::int AS played,
    SUM(wins)::int AS wins,
    SUM(draws)::int AS draws,
    SUM(losses)::int AS losses,
    SUM(goals_for)::int AS goals_for,
    SUM(goals_against)::int AS goals_against,
    (SUM(goals_for) - SUM(goals_against))::int
      AS goal_difference,
    (SUM(wins) * 3 + SUM(draws))::int AS points
  FROM results
  GROUP BY
    competition_id,
    group_name,
    team_name
),
stored AS (
  SELECT
    s.competition_id,
    NULLIF(BTRIM(s.group_name), '') AS group_name,
    s.team_name,
    s.played,
    s.wins,
    s.draws,
    s.losses,
    s.goals_for,
    s.goals_against,
    s.goal_difference,
    s.points
  FROM standings s
  JOIN leagues l
    ON l.id = s.competition_id
),
differences AS (
  SELECT
    COALESCE(c.competition_id, s.competition_id)
      AS competition_id
  FROM calculated c
  FULL JOIN stored s
    ON s.competition_id = c.competition_id
   AND s.group_name IS NOT DISTINCT FROM c.group_name
   AND s.team_name = c.team_name
  WHERE
    ROW(
      c.played,
      c.wins,
      c.draws,
      c.losses,
      c.goals_for,
      c.goals_against,
      c.goal_difference,
      c.points
    )
    IS DISTINCT FROM
    ROW(
      s.played,
      s.wins,
      s.draws,
      s.losses,
      s.goals_for,
      s.goals_against,
      s.goal_difference,
      s.points
    )
),
match_summary AS (
  SELECT
    l.id AS competition_id,
    COUNT(pm.id)::int AS played_matches,
    COUNT(
      DISTINCT NULLIF(BTRIM(pm.group_name), '')
    )::int AS match_groups
  FROM leagues l
  LEFT JOIN played_matches pm
    ON pm.competition_id = l.id
  GROUP BY l.id
),
calculated_summary AS (
  SELECT
    competition_id,
    COUNT(*)::int AS calculated_rows
  FROM calculated
  GROUP BY competition_id
),
stored_summary AS (
  SELECT
    competition_id,
    COUNT(*)::int AS stored_rows,
    COUNT(DISTINCT group_name)::int AS standings_groups
  FROM stored
  GROUP BY competition_id
),
difference_summary AS (
  SELECT
    competition_id,
    COUNT(*)::int AS divergent_rows
  FROM differences
  GROUP BY competition_id
)
SELECT
  l.id AS competition_id,
  l.name AS competition_name,
  ms.played_matches,
  ms.match_groups,
  COALESCE(cs.calculated_rows, 0)::int AS calculated_rows,
  COALESCE(ss.stored_rows, 0)::int AS stored_rows,
  COALESCE(ss.standings_groups, 0)::int
    AS standings_groups,
  COALESCE(ds.divergent_rows, 0)::int AS divergent_rows,
  CASE
    WHEN ms.played_matches = 0
      AND COALESCE(ss.stored_rows, 0) = 0
      THEN 'SEM RESULTADOS'
    WHEN COALESCE(ds.divergent_rows, 0) = 0
      THEN 'OK'
    ELSE 'DIVERGENCIAS'
  END AS status
FROM leagues l
JOIN match_summary ms
  ON ms.competition_id = l.id
LEFT JOIN calculated_summary cs
  ON cs.competition_id = l.id
LEFT JOIN stored_summary ss
  ON ss.competition_id = l.id
LEFT JOIN difference_summary ds
  ON ds.competition_id = l.id
ORDER BY l.id;
`;

export interface StandingsAuditResult {
  rows: AuditRow[];
  divergentCompetitions: AuditRow[];
}

export async function auditStandings(): Promise<StandingsAuditResult> {
  const result = await pool.query<AuditRow>(AUDIT_SQL);

  const divergentCompetitions = result.rows.filter(
    (row) => row.status === "DIVERGENCIAS"
  );

  return {
    rows: result.rows,
    divergentCompetitions
  };
}

function printAudit(rows: AuditRow[]): void {
  console.table(
    rows.map((row) => ({
      id: row.competition_id,
      competicao: row.competition_name,
      jogos: row.played_matches,
      seriesJogos: row.match_groups,
      calculadas: row.calculated_rows,
      gravadas: row.stored_rows,
      seriesClassificacao: row.standings_groups,
      divergencias: row.divergent_rows,
      estado: row.status
    }))
  );
}

async function main(): Promise<void> {
  const audit = await auditStandings();

  printAudit(audit.rows);

  if (audit.divergentCompetitions.length > 0) {
    console.error(
      `Auditoria encontrou divergencias em ` +
      `${audit.divergentCompetitions.length} competicao(oes).`
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `Auditoria concluida: ${audit.rows.length} liga(s), ` +
    "sem divergencias."
  );
}

if (require.main === module) {
  void main()
    .catch((error) => {
      console.error(
        "Falha na auditoria de classificacoes:",
        error
      );
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}