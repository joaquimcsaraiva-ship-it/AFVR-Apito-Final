import pool from "../config/database";

async function run() {
  try {
    const result = await pool.query(`
      SELECT
        scheduled_match.id AS scheduled_id,
        scheduled_match.competition_id,
        scheduled_match.external_id AS scheduled_external_id,
        scheduled_match.home_team,
        scheduled_match.away_team,
        scheduled_match.played_at AS scheduled_date,
        played_match.id AS played_id,
        played_match.external_id AS played_external_id,
        played_match.played_at AS played_date,
        played_match.home_score,
        played_match.away_score
      FROM matches scheduled_match
      JOIN matches played_match
        ON played_match.id <> scheduled_match.id
        AND played_match.competition_id =
            scheduled_match.competition_id
        AND played_match.home_team =
            scheduled_match.home_team
        AND played_match.away_team =
            scheduled_match.away_team
        AND DATE(played_match.played_at) =
            DATE(scheduled_match.played_at)
      WHERE scheduled_match.status = 'scheduled'
        AND scheduled_match.home_score IS NULL
        AND scheduled_match.away_score IS NULL
        AND played_match.home_score IS NOT NULL
        AND played_match.away_score IS NOT NULL
      ORDER BY
        scheduled_match.competition_id,
        scheduled_match.played_at,
        scheduled_match.id
    `);

    console.log(
      `Possiveis duplicados encontrados: ${result.rowCount}`
    );

    console.table(result.rows.slice(0, 50));

    console.log(
      "AUDITORIA APENAS DE LEITURA: nenhum jogo foi eliminado."
    );
  } finally {
    await pool.end();
  }
}

run().catch(error => {
  console.error("Erro na auditoria:", error);
  process.exitCode = 1;
});