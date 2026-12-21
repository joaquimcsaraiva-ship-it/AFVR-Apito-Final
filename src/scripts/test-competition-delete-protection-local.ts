import "dotenv/config";
import pool from "../config/database";
import * as repository from "../repositories/competition.repository";

const EXPECTED_DATABASE = "afvr_resultados_fpf_integration";

async function assertSafeDatabase(): Promise<void> {
  const result = await pool.query(`
    SELECT
      current_database() AS database_name,
      inet_server_addr()::text AS server_address,
      inet_server_port() AS server_port
  `);

  const current = result.rows[0];

  if (
    current.database_name !== EXPECTED_DATABASE ||
    Number(current.server_port) !== 5432 ||
    !["::1/128", "127.0.0.1/32"].includes(
      current.server_address
    )
  ) {
    throw new Error(
      "TESTE BLOQUEADO: destino PostgreSQL inesperado."
    );
  }
}

async function main(): Promise<void> {
  let competitionId: number | null = null;
  let matchId: number | null = null;

  await assertSafeDatabase();

  try {
    const competition = await pool.query(
      `
      INSERT INTO competitions (
        name, season, sport
      )
      VALUES ($1, $2, $3)
      RETURNING id
      `,
      [
        "TESTE INTEGRACAO FPF",
        "2026/2027",
        "football"
      ]
    );

    competitionId = Number(competition.rows[0].id);

    const match = await pool.query(
      `
      INSERT INTO matches (
        competition_id,
        home_team,
        away_team,
        status,
        source
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
      `,
      [
        competitionId,
        "Equipa Teste A",
        "Equipa Teste B",
        "scheduled",
        "fpf"
      ]
    );

    matchId = Number(match.rows[0].id);

    const removed = await repository.remove(competitionId);

    if (removed) {
      throw new Error(
        "FALHA: a competicao com jogos foi eliminada."
      );
    }

    const verification = await pool.query(
      `
      SELECT
        (SELECT COUNT(*) FROM competitions WHERE id = $1)
          AS competitions,
        (SELECT COUNT(*) FROM matches WHERE id = $2)
          AS matches
      `,
      [competitionId, matchId]
    );

    const counts = verification.rows[0];

    if (
      Number(counts.competitions) !== 1 ||
      Number(counts.matches) !== 1
    ) {
      throw new Error(
        "FALHA: os dados associados nao foram preservados."
      );
    }
    console.log(
      "TESTE_APROVADO: competicao e jogo preservados."
    );
  } finally {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const destination = await client.query(`
        SELECT
          current_database() AS database_name,
          inet_server_addr()::text AS server_address,
          inet_server_port() AS server_port
      `);

      const current = destination.rows[0];

      if (
        current?.database_name !== EXPECTED_DATABASE ||
        Number(current.server_port) !== 5432 ||
        !["::1/128", "127.0.0.1/32"].includes(
          current.server_address
        )
      ) {
        throw new Error(
          "LIMPEZA BLOQUEADA: base de dados inesperada."
        );
      }

      if (competitionId !== null) {
        if (matchId === null) {
          throw new Error(
            "LIMPEZA BLOQUEADA: identificador do jogo ausente."
          );
        }

        const competition = await client.query(
          `
          SELECT id
          FROM competitions
          WHERE id = $1
            AND name = $2
          FOR UPDATE
          `,
          [competitionId, "TESTE INTEGRACAO FPF"]
        );

        if (competition.rowCount !== 1) {
          throw new Error(
            "LIMPEZA BLOQUEADA: competicao inesperada."
          );
        }

        const verification = await client.query(
          `
          SELECT
            (SELECT COUNT(*) FROM matches
             WHERE competition_id = $1) AS total_matches,

            (SELECT COUNT(*) FROM matches
             WHERE id = $2
               AND competition_id = $1
               AND home_team = 'Equipa Teste A'
               AND away_team = 'Equipa Teste B')
              AS expected_matches,

            (SELECT COUNT(*) FROM standings
             WHERE competition_id = $1)
              AS standings_count,

            (SELECT COUNT(*) FROM match_sources
             WHERE match_id = $2)
              AS sources_count,

            (SELECT COUNT(*) FROM match_players
             WHERE match_id = $2)
              AS players_count,

            (SELECT COUNT(*) FROM match_events
             WHERE match_id = $2)
              AS events_count
          `,
          [competitionId, matchId]
        );

        const row = verification.rows[0];

        if (
          Number(row.total_matches) !== 1 ||
          Number(row.expected_matches) !== 1 ||
          Number(row.standings_count) !== 0 ||
          Number(row.sources_count) !== 0 ||
          Number(row.players_count) !== 0 ||
          Number(row.events_count) !== 0
        ) {
          throw new Error(
            "LIMPEZA BLOQUEADA: dados associados inesperados."
          );
        }

        const deleted = await client.query(
          `
          DELETE FROM competitions
          WHERE id = $1
            AND name = $2
          RETURNING id
          `,
          [competitionId, "TESTE INTEGRACAO FPF"]
        );

        if (deleted.rowCount !== 1) {
          throw new Error(
            "LIMPEZA BLOQUEADA: eliminacao inesperada."
          );
        }
      }

      await client.query("COMMIT");

      console.log("LIMPEZA_TESTE_CONCLUIDA");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
      await pool.end();
    }
  }
}

main().catch(error => {
  console.error("TESTE_FALHOU:", error);
  process.exitCode = 1;
});