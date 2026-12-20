import pool from "../../src/config/database";
import { rebuildStandings } from "../../src/services/standings.service";

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    connect: jest.fn()
  }
}));

describe("standings.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("ignora jogo sem serie numa competicao que possui series", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(async (sql: string, params?: unknown[]) => {
      if (sql === "BEGIN") {
        return { rows: [] };
      }

      if (sql.includes("TRUNCATE TABLE standings")) {
        return { rows: [] };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("status = 'played'")
      ) {
        return {
          rows: [
            {
              competition_id: 10,
              group_name: "Zona Norte",
              home_team: "Equipa Norte A",
              away_team: "Equipa Norte B",
              home_score: 2,
              away_score: 1
            },
            {
              competition_id: 10,
              group_name: "Zona Centro",
              home_team: "Equipa Centro A",
              away_team: "Equipa Centro B",
              home_score: 1,
              away_score: 1
            },
            {
              competition_id: 10,
              group_name: "Zona Sul",
              home_team: "Equipa Sul A",
              away_team: "Equipa Sul B",
              home_score: 0,
              away_score: 3
            },
            {
              competition_id: 10,
              group_name: null,
              home_team: "Equipa Sem Serie A",
              away_team: "Equipa Sem Serie B",
              home_score: 4,
              away_score: 2
            }
          ]
        };
      }

      if (sql.includes("INSERT INTO standings")) {
        insertedStandings.push(params ?? []);
        return { rows: [] };
      }

      if (sql === "COMMIT" || sql === "ROLLBACK") {
        return { rows: [] };
      }

      return { rows: [] };
    });

    const release = jest.fn();

    (pool.connect as jest.Mock).mockResolvedValue({
      query,
      release
    });

    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);

    await expect(
      rebuildStandings()
    ).rejects.toThrow(
      "Reconstrução interrompida"
    );
    expect(insertedStandings).toHaveLength(0);

    expect(warn).toHaveBeenCalledWith(
      "STANDINGS_SKIP_MATCH_WITHOUT_GROUP",
      expect.objectContaining({
        competitionId: 10,
        homeTeam: "Equipa Sem Serie A",
        awayTeam: "Equipa Sem Serie B"
      })
    );

    expect(query).toHaveBeenCalledWith("ROLLBACK");

    expect(query).not.toHaveBeenCalledWith("COMMIT");

    expect(release).toHaveBeenCalledTimes(1);

    warn.mockRestore();
  });
  test("nao cria classificacoes para competicao knockout", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(async (sql: string, params?: unknown[]) => {
      if (sql === "BEGIN") {
        return { rows: [] };
      }

      if (sql.includes("TRUNCATE TABLE standings")) {
        return { rows: [] };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("status = 'played'")
      ) {
        if (
          sql.includes("competition_format") &&
          sql.includes("'league'") &&
          sql.includes("'group_knockout'")
        ) {
          return {
            rows: []
          };
        }

        return {
          rows: [
            {
              competition_id: 30,
              group_name: null,
              home_team: "Equipa A",
              away_team: "Equipa B",
              home_score: 4,
              away_score: 2
            }
          ]
        };
      }

      if (sql.includes("INSERT INTO standings")) {
        insertedStandings.push(params ?? []);
        return { rows: [] };
      }

      if (sql === "COMMIT" || sql === "ROLLBACK") {
        return { rows: [] };
      }

      return { rows: [] };
    });

    const release = jest.fn();

    (pool.connect as jest.Mock).mockResolvedValue({
      query,
      release
    });

    await rebuildStandings();

    expect(insertedStandings).toHaveLength(0);
    expect(query).toHaveBeenCalledWith("COMMIT");
    expect(release).toHaveBeenCalled();
  });
  test("calcula corretamente uma vitoria numa liga", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(
      async (
        sql: string,
        params?: unknown[]
      ) => {
        if (sql === "BEGIN") {
          return { rows: [] };
        }

        if (
          sql.includes(
            "TRUNCATE TABLE standings"
          )
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM matches") &&
          sql.includes("status = 'played'")
        ) {
          return {
            rows: [
              {
                competition_id: 6,
                group_name: null,
                home_team: "Equipa A",
                away_team: "Equipa B",
                home_score: 3,
                away_score: 1
              }
            ]
          };
        }

        if (
          sql.includes(
            "INSERT INTO standings"
          )
        ) {
          insertedStandings.push(
            params ?? []
          );

          return { rows: [] };
        }

        if (
          sql === "COMMIT" ||
          sql === "ROLLBACK"
        ) {
          return { rows: [] };
        }

        return { rows: [] };
      }
    );

    const release = jest.fn();

    (pool.connect as jest.Mock)
      .mockResolvedValue({
        query,
        release
      });

    await rebuildStandings();

    expect(insertedStandings)
      .toHaveLength(2);

    const home =
      insertedStandings.find(
        params =>
          params[3] === "Equipa A"
      );

    const away =
      insertedStandings.find(
        params =>
          params[3] === "Equipa B"
      );

    expect(home).toEqual([
      6,
      "",
      null,
      "Equipa A",
      1,
      1,
      0,
      0,
      3,
      1,
      2,
      3,
      null,
      null
    ]);

    expect(away).toEqual([
      6,
      "",
      null,
      "Equipa B",
      1,
      0,
      0,
      1,
      1,
      3,
      -2,
      0,
      null,
      null
    ]);

    expect(query)
      .toHaveBeenCalledWith("COMMIT");

    expect(release)
      .toHaveBeenCalled();
  });
  test("acumula corretamente vitoria e empate", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(
      async (
        sql: string,
        params?: unknown[]
      ) => {
        if (sql === "BEGIN") {
          return { rows: [] };
        }

        if (
          sql.includes(
            "TRUNCATE TABLE standings"
          )
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM matches") &&
          sql.includes("status = 'played'")
        ) {
          return {
            rows: [
              {
                competition_id: 6,
                group_name: null,
                home_team: "Equipa A",
                away_team: "Equipa B",
                home_score: 3,
                away_score: 1
              },
              {
                competition_id: 6,
                group_name: null,
                home_team: "Equipa A",
                away_team: "Equipa C",
                home_score: 2,
                away_score: 2
              }
            ]
          };
        }

        if (
          sql.includes(
            "INSERT INTO standings"
          )
        ) {
          insertedStandings.push(
            params ?? []
          );

          return { rows: [] };
        }

        if (
          sql === "COMMIT" ||
          sql === "ROLLBACK"
        ) {
          return { rows: [] };
        }

        return { rows: [] };
      }
    );

    const release = jest.fn();

    (pool.connect as jest.Mock)
      .mockResolvedValue({
        query,
        release
      });

    await rebuildStandings();

    const home =
      insertedStandings.find(
        params =>
          params[3] === "Equipa A"
      );

    expect(home).toEqual([
      6,
      "",
      null,
      "Equipa A",
      2,
      1,
      1,
      0,
      5,
      3,
      2,
      4,
      null,
      null
    ]);

    expect(home?.[4]).toBe(
      Number(home?.[5]) +
      Number(home?.[6]) +
      Number(home?.[7])
    );

    expect(home?.[10]).toBe(
      Number(home?.[8]) -
      Number(home?.[9])
    );
    expect(home?.[11]).toBe(
      Number(home?.[5]) * 3 +
      Number(home?.[6])
    );
  });
  test("cria classificacao para competicao group_knockout", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(
      async (
        sql: string,
        params?: unknown[]
      ) => {
        if (sql === "BEGIN") {
          return { rows: [] };
        }

        if (
          sql.includes(
            "TRUNCATE TABLE standings"
          )
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM matches") &&
          sql.includes("status = 'played'")
        ) {
          expect(sql).toContain(
            "'group_knockout'"
          );

          return {
            rows: [
              {
                competition_id: 10,
                group_name: "Zona Norte",
                home_team: "Equipa A",
                away_team: "Equipa B",
                home_score: 2,
                away_score: 0
              }
            ]
          };
        }

        if (
          sql.includes(
            "INSERT INTO standings"
          )
        ) {
          insertedStandings.push(
            params ?? []
          );

          return { rows: [] };
        }

        if (
          sql === "COMMIT" ||
          sql === "ROLLBACK"
        ) {
          return { rows: [] };
        }

        return { rows: [] };
      }
    );

    const release = jest.fn();

    (pool.connect as jest.Mock)
      .mockResolvedValue({
        query,
        release
      });

    await rebuildStandings();

    expect(insertedStandings)
      .toHaveLength(2);

    const home =
      insertedStandings.find(
        params =>
          params[3] === "Equipa A"
      );

    const away =
      insertedStandings.find(
        params =>
          params[3] === "Equipa B"
      );

    expect(home).toEqual([
      10,
      "Zona Norte",
      null,
      "Equipa A",
      1,
      1,
      0,
      0,
      2,
      0,
      2,
      3,
      null,
      null
    ]);

    expect(away).toEqual([
      10,
      "Zona Norte",
      null,
      "Equipa B",
      1,
      0,
      0,
      1,
      0,
      2,
      -2,
      0,
      null,
      null
    ]);

    expect(query)
      .toHaveBeenCalledWith("COMMIT");

    expect(release)
      .toHaveBeenCalled();
  });
  test("faz rollback e liberta a ligacao quando a reconstrução falha", async () => {
    const error =
      new Error("Falha de teste no INSERT");

    const query = jest.fn(
      async (sql: string) => {
        if (sql === "BEGIN") {
          return { rows: [] };
        }

        if (
          sql.includes(
            "TRUNCATE TABLE standings"
          )
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM matches") &&
          sql.includes("status = 'played'")
        ) {
          return {
            rows: [
              {
                competition_id: 6,
                group_name: null,
                home_team: "Equipa A",
                away_team: "Equipa B",
                home_score: 1,
                away_score: 0
              }
            ]
          };
        }

        if (
          sql.includes(
            "INSERT INTO standings"
          )
        ) {
          throw error;
        }

        if (sql === "ROLLBACK") {
          return { rows: [] };
        }

        return { rows: [] };
      }
    );

    const release = jest.fn();

    (pool.connect as jest.Mock)
      .mockResolvedValue({
        query,
        release
      });

    await expect(
      rebuildStandings()
    ).rejects.toThrow(
      "Falha de teste no INSERT"
    );

    expect(query)
      .toHaveBeenCalledWith("ROLLBACK");

    expect(query)
      .not.toHaveBeenCalledWith("COMMIT");

    expect(release)
      .toHaveBeenCalledTimes(1);
  });
  test("transmite e grava classificacoes separadas por fase", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(
      async (sql: string, params?: unknown[]) => {
        if (
          sql === "BEGIN" ||
          sql === "COMMIT" ||
          sql === "ROLLBACK" ||
          sql.includes("TRUNCATE TABLE standings")
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM matches") &&
          sql.includes("status = 'played'")
        ) {
          expect(sql).toContain("m.phase_name");

          return {
            rows: [
              {
                competition_id: 13,
                group_name: null,
                phase_name: "1.ª Fase",
                home_team: "Equipa A",
                away_team: "Equipa B",
                home_score: 3,
                away_score: 1
              },
              {
                competition_id: 13,
                group_name: null,
                phase_name: "2.ª Fase",
                home_team: "Equipa A",
                away_team: "Equipa B",
                home_score: 0,
                away_score: 2
              }
            ]
          };
        }

        if (sql.includes("INSERT INTO standings")) {
          expect(sql).toContain("phase_name");
          insertedStandings.push(params ?? []);
          return { rows: [] };
        }

        return { rows: [] };
      }
    );

    const release = jest.fn();

    (pool.connect as jest.Mock).mockResolvedValue({
      query,
      release
    });

    await rebuildStandings();

    expect(insertedStandings).toHaveLength(4);

    expect(insertedStandings).toEqual(
      expect.arrayContaining([
        expect.arrayContaining([
          13, "", "1.ª Fase", "Equipa A"
        ]),
        expect.arrayContaining([
          13, "", "2.ª Fase", "Equipa A"
        ])
      ])
    );

    expect(query).toHaveBeenCalledWith("COMMIT");
    expect(release).toHaveBeenCalledTimes(1);
  });
  test("transporta um terco dos pontos para a segunda fase", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(async (sql: string, params?: unknown[]) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK" ||
        sql.includes("TRUNCATE TABLE standings")
      ) {
        return { rows: [] };
      }

      if (sql.includes("FROM matches")) {
        return {
          rows: [
            {
              competition_id: 13,
              group_name: null,
              phase_name: "1.ª Fase",
              home_team: "Equipa A",
              away_team: "Equipa B",
              home_score: 1,
              away_score: 0
            },
            {
              competition_id: 13,
              group_name: null,
              phase_name: "2.ª Fase",
              home_team: "Equipa A",
              away_team: "Equipa B",
              home_score: 2,
              away_score: 0
            }
          ]
        };
      }

      if (sql.includes("INSERT INTO standings")) {
        insertedStandings.push(params ?? []);
        return { rows: [] };
      }

      return { rows: [] };
    });

    const release = jest.fn();

    (pool.connect as jest.Mock).mockResolvedValue({
      query,
      release
    });

    await rebuildStandings();

    const secondPhase = insertedStandings.find(
      params =>
        params[2] === "2.ª Fase" &&
        params[3] === "Equipa A"
    );

    expect(secondPhase?.[11]).toBe(3);
    expect(secondPhase?.[12]).toBe(4);
    expect(secondPhase?.[13]).toBe(1);

    expect(query).toHaveBeenCalledWith("COMMIT");
    expect(release).toHaveBeenCalledTimes(1);
  });
  test("preserva pontos fracionarios sem arredondamento", async () => {
    const insertedStandings: unknown[][] = [];

    const query = jest.fn(async (sql: string, params?: unknown[]) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK" ||
        sql.includes("TRUNCATE TABLE standings")
      ) {
        return { rows: [] };
      }

      if (sql.includes("FROM matches")) {
        return {
          rows: [
            {
              competition_id: 13,
              group_name: null,
              phase_name: "1.ª Fase",
              home_team: "Equipa A",
              away_team: "Equipa B",
              home_score: 1,
              away_score: 1
            },
            {
              competition_id: 13,
              group_name: null,
              phase_name: "1.ª Fase",
              home_team: "Equipa A",
              away_team: "Equipa C",
              home_score: 3,
              away_score: 0
            },
            {
              competition_id: 13,
              group_name: null,
              phase_name: "1.ª Fase",
              home_team: "Equipa A",
              away_team: "Equipa D",
              home_score: 2,
              away_score: 0
            },
            {
              competition_id: 13,
              group_name: null,
              phase_name: "2.ª Fase",
              home_team: "Equipa A",
              away_team: "Equipa B",
              home_score: 2,
              away_score: 0
            }
          ]
        };
      }
      if (sql.includes("INSERT INTO standings")) {
        insertedStandings.push(params ?? []);
        return { rows: [] };
      }

      return { rows: [] };
    });

    const release = jest.fn();

    (pool.connect as jest.Mock).mockResolvedValue({
      query,
      release
    });
    await rebuildStandings();

    const secondPhase = insertedStandings.find(
      params =>
        params[2] === "2.ª Fase" &&
        params[3] === "Equipa A"
    );

    expect(secondPhase?.[11]).toBe(3);
    expect(secondPhase?.[12]).toBe(16);
    expect(secondPhase?.[13]).toBe(3);

    expect(query).toHaveBeenCalledWith("COMMIT");
    expect(release).toHaveBeenCalledTimes(1);
  });
  test("faz rollback quando faltam pontos da primeira fase", async () => {
    const query = jest.fn(async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "ROLLBACK" ||
        sql.includes("TRUNCATE TABLE standings")
      ) {
        return { rows: [] };
      }
      if (sql.includes("FROM matches")) {
        return {
          rows: [
            {
              competition_id: 13,
              group_name: null,
              phase_name: "2.ª Fase",
              home_team: "Equipa A",
              away_team: "Equipa B",
              home_score: 2,
              away_score: 0
            }
          ]
        };
      }
      if (sql.includes("INSERT INTO standings")) {
        return { rows: [] };
      }

      return { rows: [] };
    });

    const release = jest.fn();

    (pool.connect as jest.Mock).mockResolvedValue({
      query,
      release
    });
    await expect(
      rebuildStandings()
    ).rejects.toThrow(
      "Pontos da primeira fase não encontrados"
    );

    expect(query).toHaveBeenCalledWith("ROLLBACK");

    expect(query).not.toHaveBeenCalledWith("COMMIT");

    expect(release).toHaveBeenCalledTimes(1);
  });
});
      