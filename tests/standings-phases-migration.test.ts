import { readFileSync } from "fs";
import { resolve } from "path";

describe("migration 019 - standings phases", () => {
  const migration = readFileSync(
    resolve(
      process.cwd(),
      "database",
      "019-standings-phases.sql"
    ),
    "utf8"
  );

  test("adiciona a coluna phase_name", () => {
    expect(migration).toMatch(
      /ADD COLUMN IF NOT EXISTS phase_name VARCHAR\(100\)/i
    );
  });

  test("adiciona as colunas de pontos fracionarios", () => {
    expect(migration).toMatch(
      /ADD COLUMN IF NOT EXISTS points_numerator BIGINT/i
    );

    expect(migration).toMatch(
      /ADD COLUMN IF NOT EXISTS points_denominator BIGINT/i
    );
  });

  test("protege numerador e denominador", () => {
    expect(migration).toMatch(
      /points_numerator\s*>=\s*0/i
    );

    expect(migration).toMatch(
      /points_denominator\s*>\s*0/i
    );

    expect(migration).toMatch(
      /points_numerator IS NULL/i
    );

    expect(migration).toMatch(
      /points_denominator IS NULL/i
    );
  });

  test("define unicidade por competicao fase grupo e equipa", () => {
    expect(migration).toMatch(
      /UNIQUE NULLS NOT DISTINCT\s*\(\s*competition_id,\s*phase_name,\s*group_name,\s*team_name\s*\)/i
    );
  });

  test("nao elimina dados da tabela standings", () => {
    expect(migration).not.toMatch(
      /\bTRUNCATE\s+(TABLE\s+)?standings\b/i
    );

    expect(migration).not.toMatch(
      /\bDELETE\s+FROM\s+standings\b/i
    );

    expect(migration).not.toMatch(
      /\bDROP\s+TABLE\s+standings\b/i
    );
  });
});