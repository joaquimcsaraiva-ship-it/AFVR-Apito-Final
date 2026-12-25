import "dotenv/config";
import { Pool } from "pg";
import request from "supertest";
import app from "../src/app";

import { getMatchDetails } from
  "../src/repositories/match-detail.repository";

import poolRepository from "../src/config/database";

const runRealDatabaseTest =
  process.env.AFVR_RUN_REAL_DB_TEST === "true";

(runRealDatabaseTest ? describe : describe.skip)(
  "Ficha real do jogo 322 - leitura segura",
  () => {

  it("devolve 35 jogadores e 20 acontecimentos", async () => {
    const pool = new Pool({
      host: "127.0.0.1",
      port: 5432,
      database: "afvr_resultados",
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: false,
      max: 1,
      connectionTimeoutMillis: 5000
    });

    let client: import("pg").PoolClient;

try {
  client = await pool.connect();
} catch (error) {
  await pool.end();
  throw error;
}
    try {
      await client.query("BEGIN READ ONLY");

      const identity = await client.query(`
        SELECT
          current_database() AS database_name,
          inet_server_addr()::text AS server_address,
          inet_server_port() AS server_port
      `);

      expect(identity.rows[0]).toEqual({
        database_name: "afvr_resultados",
        server_address: "127.0.0.1/32",

        server_port: 5432
      });

      const match = await client.query(
        `
          SELECT external_id
          FROM matches
          WHERE id = $1
        `,
        [322]
      );

      expect(match.rows[0]?.external_id)
        .toBe("fpf:2586317");

      const players = await client.query(
        `
          SELECT COUNT(*)::integer AS total
          FROM match_players
          WHERE match_id = $1
        `,
        [322]
      );

      const events = await client.query(
        `
          SELECT COUNT(*)::integer AS total
          FROM match_events
          WHERE match_id = $1
        `,
        [322]
      );

      expect(players.rows[0]?.total).toBe(35);
      expect(events.rows[0]?.total).toBe(20);
      const querySpy = jest
        .spyOn(poolRepository, "query")
        .mockImplementation(
          ((...args: Parameters<typeof client.query>) =>
            client.query(...args)) as typeof poolRepository.query
        );

      try {
        const details = await getMatchDetails(322);

        expect(details.matchId).toBe(322);
        expect(details.players).toHaveLength(35);
        expect(details.events).toHaveLength(20);
        const response = await request(app)
          .get("/api/results/322/details");

        expect(response.status).toBe(200);
        expect(response.body.matchId).toBe(322);
        expect(response.body.players).toHaveLength(35);
        expect(response.body.events).toHaveLength(20);
      } finally {
        querySpy.mockRestore();
      }

    } finally {
      try {
        await client.query("ROLLBACK");
      } finally {
        client.release();
        await pool.end();
      }
    }
  });
});