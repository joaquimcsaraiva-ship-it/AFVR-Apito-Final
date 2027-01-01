import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Pool, PoolClient } from "pg";

describe("migration 027 - player photo authorizations", () => {
  let pool: Pool;
  let client: PoolClient;

  beforeAll(async () => {
    pool = new Pool({
      host: "localhost",
      port: Number(process.env.DB_PORT || 5432),
      database: "afvr_resultados",
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: false
    });

    client = await pool.connect();

    const target = await client.query(`
      SELECT
        current_database() AS database,
        inet_server_addr()::text AS server
    `);

    const { database, server } = target.rows[0];

    const localServers = [
      "127.0.0.1",
      "127.0.0.1/32",
      "::1",
      "::1/128"
    ];

    if (
      database !== "afvr_resultados" ||
      !localServers.includes(server)
    ) {
      throw new Error("A base de dados não é local.");
    }

    const migrationPath = path.join(
      process.cwd(),
      "database",
      "027-player-photo-authorizations.sql"
    );

    const migration = fs
      .readFileSync(migrationPath, "utf8")
      .replace(/^\uFEFF/, "")
      .replace(/^\s*BEGIN\s*;/im, "")
      .replace(/^\s*COMMIT\s*;/im, "");

    await client.query("BEGIN");
    await client.query(migration);
  });

  afterAll(async () => {
    if (client) {
      await client.query("ROLLBACK");
      client.release();
    }

    if (pool) {
      await pool.end();
    }
  });

async function expectRejected(
  sql: string,
  expectedCode: string
): Promise<void> {
  await client.query("SAVEPOINT test_case");

  let actualCode: string | undefined;

  try {
    await client.query(sql);
  } catch (error) {
    actualCode = (error as { code?: string }).code;
  } finally {
    await client.query("ROLLBACK TO SAVEPOINT test_case");
    await client.query("RELEASE SAVEPOINT test_case");
  }

  expect(actualCode).toBe(expectedCode);
}

  it("cria a tabela de autorizações", async () => {
    const result = await client.query(`
      SELECT to_regclass(
        'public.player_photo_authorizations'
      ) AS tabela
    `);

    expect(result.rows[0].tabela).toBe(
      "player_photo_authorizations"
    );
  });

  it("rejeita estados inválidos", async () => {
    await expectRejected(`
      INSERT INTO player_photo_authorizations (
        fpf_player_id,
        photo_source,
        evidence_reference,
        authorized_by,
        authorization_scope,
        status
      )
      VALUES (
        4534238,
        'teste',
        'documento-teste',
        'responsavel-teste',
        'teste-local',
        'invalid'
      )
`, "23514");
  });

  it("rejeita autorizações sem comprovativo", async () => {
    await expectRejected(`
      INSERT INTO player_photo_authorizations (
        fpf_player_id,
        photo_source,
        evidence_reference,
        authorized_by,
        authorization_scope
      )
      VALUES (
        4534238,
        'teste',
        '',
        'responsavel-teste',
        'teste-local'
      )
    `, "23514");
  });

  it("rejeita revogação sem data", async () => {
    await expectRejected(`
      INSERT INTO player_photo_authorizations (
        fpf_player_id,
        photo_source,
        evidence_reference,
        authorized_by,
        authorization_scope,
        status,
        reviewed_by,
        reviewed_at
      )
      VALUES (
        4534238,
        'teste',
        'documento-teste',
        'responsavel-teste',
        'teste-local',
        'revoked',
        'admin-teste',
        NOW()
      )
    `, "23514");
  });

  it("rejeita jogador inexistente", async () => {
    await expectRejected(`
      INSERT INTO player_photo_authorizations (
        fpf_player_id,
        photo_source,
        evidence_reference,
        authorized_by,
        authorization_scope
      )
      VALUES (
        999999999999,
        'teste',
        'documento-teste',
        'responsavel-teste',
        'teste-local'
      )
`, "23503");
  });
it("rejeita validade anterior a revisao", async () => {
  await expectRejected(`
    INSERT INTO player_photo_authorizations (
      fpf_player_id,
      photo_source,
      evidence_reference,
      authorized_by,
      authorization_scope,
      authorization_expires_at,
      status,
      reviewed_by,
      reviewed_at
    )
    VALUES (
      4534238,
      'teste',
      'documento-teste',
      'responsavel-teste',
      'teste-local',
      NOW() - INTERVAL '1 day',
      'approved',
      'admin-teste',
      NOW()
    )
  `, "23514");
});

it("rejeita data de revogacao sem estado revogado", async () => {
  await expectRejected(`
    INSERT INTO player_photo_authorizations (
      fpf_player_id,
      photo_source,
      evidence_reference,
      authorized_by,
      authorization_scope,
      status,
      revoked_at
    )
    VALUES (
      4534238,
      'teste',
      'documento-teste',
      'responsavel-teste',
      'teste-local',
      'pending',
      NOW()
    )
  `, "23514");
});
});