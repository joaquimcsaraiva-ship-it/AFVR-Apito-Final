import pool from "../config/database";

import { rebuildStandings }
  from "../services/standings.service";
async function main() {
  const result = await pool.query(`
    SELECT
      current_database() AS database_name,
      inet_server_addr()::text AS server_address,
      inet_server_port() AS server_port
  `);

  const current = result.rows[0];

  if (
    current?.database_name !== "afvr_resultados_migration_019_test" ||
    Number(current?.server_port) !== 5432 ||
    !["::1/128", "127.0.0.1/32"].includes(
      current?.server_address
    )
  ) {
    throw new Error(
      "Reconstrução bloqueada: ligação não corresponde à base isolada de testes."
    );
  }

  await rebuildStandings();

  console.log(
    "Classificações recalculadas com sucesso."
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });