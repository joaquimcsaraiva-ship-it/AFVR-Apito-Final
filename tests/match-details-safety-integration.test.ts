import "dotenv/config";
import { Pool } from "pg";

const RUN_INTEGRATION_TEST =
  process.env.AFVR_RUN_SAFETY_INTEGRATION === "true";

const EXPECTED_DATABASE =
  "afvr_resultados_fpf_integration";

(RUN_INTEGRATION_TEST ? describe : describe.skip)(
  "Seguranca da persistencia FPF - integracao",
  () => {
    it("confirma a base de integracao autorizada", async () => {
      const pool = new Pool({
        host: "127.0.0.1",
        port: 5432,
        database: EXPECTED_DATABASE,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: false,
        max: 1,
        connectionTimeoutMillis: 5000
      });

      try {
        const client = await pool.connect();

        try {
          await client.query("BEGIN READ ONLY");

          const result = await client.query(`
            SELECT
              current_database() AS database_name,
              inet_server_addr()::text AS server_address,
              inet_server_port() AS server_port
          `);

          expect(result.rows[0]?.database_name)
            .toBe(EXPECTED_DATABASE);

          expect([
            "127.0.0.1",
            "127.0.0.1/32"
          ]).toContain(result.rows[0]?.server_address);

          expect(Number(result.rows[0]?.server_port))
            .toBe(5432);
        } finally {
          try {
            await client.query("ROLLBACK");
          } finally {
            client.release();
          }
        }
      } finally {
        await pool.end();
      }
    });

    it("impede escritas numa transacao READ ONLY", async () => {
      const pool = new Pool({
        host: "127.0.0.1",
        port: 5432,
        database: EXPECTED_DATABASE,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: false,
        max: 1,
        connectionTimeoutMillis: 5000
      });

      try {
        const client = await pool.connect();

        try {
          await client.query("BEGIN READ ONLY");

          await expect(
            client.query(`
              INSERT INTO competitions (
                name,
                season,
                sport
              )
              VALUES (
                'AFVR_TESTE_READ_ONLY',
                '2026/2027',
                'football'
              )
            `)
          ).rejects.toThrow();
        } finally {
          try {
            await client.query("ROLLBACK");
          } finally {
            client.release();
          }
        }
      } finally {
        await pool.end();
      }
    });
  }
);
