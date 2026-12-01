import "dotenv/config";

import pool from "../config/database";

interface PhaseAuditRow {
  competition_id: number;
  competition_name: string;
  total_matches: number;
  with_phase: number;
  without_phase: number;
  first_phase: number;
  second_phase: number;
  gold: number;
  silver: number;
  bronze: number;
  playoff: number;
}

async function main(): Promise<void> {
  const result =
    await pool.query<PhaseAuditRow>(`
      SELECT
        c.id AS competition_id,
        c.name AS competition_name,
        COUNT(m.id)::int AS total_matches,

        COUNT(m.phase_name)::int
          AS with_phase,

        COUNT(m.id) FILTER (
          WHERE m.phase_name IS NULL
        )::int AS without_phase,

        COUNT(m.id) FILTER (
          WHERE m.phase_name = '1.ª Fase'
        )::int AS first_phase,

        COUNT(m.id) FILTER (
          WHERE m.phase_name = '2.ª Fase'
        )::int AS second_phase,

        COUNT(m.id) FILTER (
          WHERE m.phase_name = 'Liga de Ouro'
        )::int AS gold,

        COUNT(m.id) FILTER (
          WHERE m.phase_name = 'Liga de Prata'
        )::int AS silver,

        COUNT(m.id) FILTER (
          WHERE m.phase_name = 'Liga de Bronze'
        )::int AS bronze,

        COUNT(m.id) FILTER (
          WHERE m.phase_name = 'Play-Off'
        )::int AS playoff

      FROM competitions c

      LEFT JOIN matches m
        ON m.competition_id = c.id

      WHERE c.id BETWEEN 6 AND 17

      GROUP BY
        c.id,
        c.name

      ORDER BY
        c.id
    `);

  console.table(
    result.rows.map((row) => ({
      id:
        Number(row.competition_id),

      competicao:
        row.competition_name,

      jogos:
        Number(row.total_matches),

      comFase:
        Number(row.with_phase),

      semFase:
        Number(row.without_phase),

      fase1:
        Number(row.first_phase),

      fase2:
        Number(row.second_phase),

      ouro:
        Number(row.gold),

      prata:
        Number(row.silver),

      bronze:
        Number(row.bronze),

      playoff:
        Number(row.playoff)
    }))
  );

  const totals =
    result.rows.reduce(
      (summary, row) => {
        summary.matches +=
          Number(row.total_matches);

        summary.withPhase +=
          Number(row.with_phase);

        summary.withoutPhase +=
          Number(row.without_phase);

        return summary;
      },
      {
        matches: 0,
        withPhase: 0,
        withoutPhase: 0
      }
    );

  console.log(
    "MATCH_PHASE_AUDIT_SUMMARY",
    totals
  );
}

void main()
  .catch((error) => {
    console.error(
      "Falha na auditoria de fases:",
      error instanceof Error
        ? error.message
        : error
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });