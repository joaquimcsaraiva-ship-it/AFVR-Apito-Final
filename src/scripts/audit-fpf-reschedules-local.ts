import pool from "../config/database";
import {
  auditMatchReschedules,
  type RescheduleAuditMatch
} from "../services/match-reschedule-audit.service";

async function main(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN READ ONLY");

    const identity = await client.query<{
      database_name: string;
      server_address: string | null;
    }>(`
      SELECT
        current_database() AS database_name,
        inet_server_addr()::text AS server_address
    `);

    const database = identity.rows[0];

    if (
      database?.database_name !== "afvr_resultados" ||
     !["127.0.0.1", "127.0.0.1/32", "::1", "::1/128"].includes(
        database.server_address ?? ""
      )
    ) {
      throw new Error(
        "AUDITORIA_BLOQUEADA_BASE_NAO_LOCAL"
      );
    }

    console.log("BASE_LOCAL_CONFIRMADA", database);

    const result = await client.query<RescheduleAuditMatch>(`
      SELECT
        m.id,
        m.competition_id,
        c.fpf_competition_id,
        m.external_id,
        m.home_team,
        m.away_team,
        m.played_at,
        m.status,
        m.home_score,
        m.away_score,
        m.source,
        m.phase_name,
        m.group_name
      FROM matches m
      JOIN competitions c
        ON c.id = m.competition_id
      WHERE m.competition_id = 6
        AND m.source = 'fpf'
        AND m.status IN ('scheduled', 'played')
      ORDER BY m.played_at, m.id
    `);

    const matches = result.rows.map((row) => ({
      ...row,
      id: Number(row.id),
      competition_id: Number(row.competition_id),
      fpf_competition_id:
        row.fpf_competition_id == null
          ? null
          : Number(row.fpf_competition_id),
      played_at: new Date(row.played_at).toISOString()
    }));
    const audit = auditMatchReschedules(matches);

    console.log(
      "TOTAL_JOGOS_ANALISADOS",
      matches.length
    );

    console.log(
      "TOTAL_CANDIDATOS",
      audit.candidates.length
    );
    console.table(
      audit.candidates.map((candidate) => ({
        competicao: candidate.competitionId,
        jogos: candidate.matchIds.join(" / "),
        primeiraData: candidate.dates[0],
        segundaData: candidate.dates[1],
        mesmoHorario: candidate.sameTime,
estado: candidate.status,
prioridade: candidate.priority
      }))
    );
    await client.query("ROLLBACK");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}
main().catch((error) => {
  console.error(
    "ERRO_AUDITORIA_REAGENDAMENTOS",
    error instanceof Error
      ? error.message
      : error
  );

  process.exitCode = 1;
});
