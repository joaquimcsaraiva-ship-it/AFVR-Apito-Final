import "dotenv/config";
import pool from "../config/database";
import * as repository from "../repositories/competition.repository";

const EXPECTED_DATABASE = "afvr_resultados_fpf_integration";

async function assertSafeDatabase(
  client: { query: typeof pool.query }
): Promise<void> {
  const result = await client.query(`
    SELECT
      current_database() AS database_name,
      inet_server_addr()::text AS server_address,
      inet_server_port() AS server_port
  `);

  const current = result.rows[0];

  if (
    current?.database_name !== EXPECTED_DATABASE ||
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
  let standingId: number | null = null;

  try {
    await assertSafeDatabase(pool);

    const competition = await pool.query(
      `
      INSERT INTO competitions (name, season, sport)
      VALUES ($1, $2, $3)
      RETURNING id
      `,
      ["TESTE INTEGRACAO STANDINGS", "2026/2027", "football"]
    );

    competitionId = Number(competition.rows[0].id);

    const standing = await pool.query(
      `
      INSERT INTO standings (competition_id, team_name)
      VALUES ($1, $2)
      RETURNING id
      `,
      [competitionId, "Equipa Classificacao Teste"]
    );

    standingId = Number(standing.rows[0].id);

    const removed = await repository.remove(competitionId);

    if (removed) {
      throw new Error(
        "FALHA: competicao com classificacao foi eliminada."
      );
    }

    const verification = await pool.query(
      `
      SELECT
        (SELECT COUNT(*) FROM competitions WHERE id = $1)
          AS competitions,
        (SELECT COUNT(*) FROM standings WHERE id = $2)
          AS standings,
        (SELECT COUNT(*) FROM matches WHERE competition_id = $1)
          AS matches
      `,
      [competitionId, standingId]
    );

    const row = verification.rows[0];

    if (
      Number(row.competitions) !== 1 ||
      Number(row.standings) !== 1 ||
      Number(row.matches) !== 0
    ) {
      throw new Error(
        "FALHA: competicao ou classificacao nao preservada."
      );
    }

    console.log(
      "TESTE_APROVADO: competicao e classificacao preservadas."
    );
  } finally {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await assertSafeDatabase(client);

      if (competitionId !== null) {
        if (standingId === null) {
          throw new Error(
            "LIMPEZA BLOQUEADA: classificacao nao identificada."
          );
        }

        const competition = await client.query(
          `
          SELECT id
          FROM competitions
          WHERE id = $1 AND name = $2
          FOR UPDATE
          `,
          [competitionId, "TESTE INTEGRACAO STANDINGS"]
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
             WHERE competition_id = $1) AS matches_count,
            (SELECT COUNT(*) FROM standings
             WHERE competition_id = $1) AS standings_count,
            (SELECT COUNT(*) FROM standings
             WHERE id = $2
               AND competition_id = $1
               AND team_name = 'Equipa Classificacao Teste')
              AS expected_standings
          `,
          [competitionId, standingId]
        );

        const row = verification.rows[0];

        if (
          Number(row.matches_count) !== 0 ||
          Number(row.standings_count) !== 1 ||
          Number(row.expected_standings) !== 1
        ) {
          throw new Error(
            "LIMPEZA BLOQUEADA: dados inesperados."
          );
        }

        const deleted = await client.query(
          `
          DELETE FROM competitions
          WHERE id = $1 AND name = $2
          RETURNING id
          `,
          [competitionId, "TESTE INTEGRACAO STANDINGS"]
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
    }
  }
}

main()
  .catch(error => {
    console.error("TESTE_FALHOU:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
