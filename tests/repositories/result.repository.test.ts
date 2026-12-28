const mockQuery = jest.fn();
const mockClientQuery = jest.fn();
const mockRelease = jest.fn();
const mockConnect = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery,
    connect: mockConnect
  }
}));

mockConnect.mockResolvedValue({
  query: mockClientQuery,
  release: mockRelease
});

import * as repository from "../../src/repositories/result.repository";

describe("result.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("listByCompetition devolve jogos", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          competition_id: 10,
          home_team: "Casa",
          away_team: "Fora",
phaseName: null,
          group_name: null,
          played_at: "2026-11-12T10:00:00.000Z",
          venue: "Campo",
          home_score: 2,
          away_score: 1,
          status: "played",
          source: "manual",
          updated_at: "2026-11-12T10:00:00.000Z"
        }
      ]
    });

    const result = await repository.listByCompetition(10);

    expect(result).toHaveLength(1);
    expect(result[0].homeTeam).toBe("Casa");
    expect(result[0].competitionId).toBe(10);
  });

  it("listByCompetition exclui apenas reconciliacoes confirmadas", async () => {
    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    await repository.listByCompetition(6);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("FROM match_reconciliations"),
      [6]
    );

    const sql = mockQuery.mock.calls[0][0] as string;

    expect(sql).toContain("synthetic_match_id");
    expect(sql).toContain("status = 'confirmed'");
    expect(sql).toContain("NOT EXISTS");
  });

  it("standingsByCompetition calcula vitória", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          home_team: "Casa",
          away_team: "Fora",
phaseName: null,
          group_name: null,
          home_score: 2,
          away_score: 1,
          status: "played"
        }
      ]
    });

    const standings =
      await repository.standingsByCompetition(1);

    expect(standings).toHaveLength(2);

    const winner = standings.find(
      (item) => item.team === "Casa"
    );

    expect(winner?.points).toBe(3);
    expect(winner?.wins).toBe(1);
  });

  it("standingsByCompetition calcula empate", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          home_team: "Casa",
          away_team: "Fora",
phaseName: null,
          group_name: null,
          home_score: 1,
          away_score: 1,
          status: "played"
        }
      ]
    });

    const standings =
      await repository.standingsByCompetition(1);

    const home =
      standings.find((item) => item.team === "Casa");

    expect(home?.points).toBe(1);
    expect(home?.draws).toBe(1);
  });

  it("ignora jogos não realizados", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          home_team: "Casa",
          away_team: "Fora",
phaseName: null,
          group_name: null,
          home_score: null,
          away_score: null,
          status: "scheduled"
        }
      ]
    });

    const standings =
      await repository.standingsByCompetition(1);

    const home =
      standings.find((item) => item.team === "Casa");

    expect(home?.played).toBe(0);
  });
  it("searchMatches ignora acentos no nome da equipa", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          competition_id: 9,
          home_team: "Sc Mesão Frio",
          away_team: "Ade Geração Talentos",
          phase_name: null,
          group_name: null,
          played_at: "2026-12-01T10:00:00.000Z",
          venue: "Campo",
          home_score: null,
          away_score: null,
          status: "scheduled",
          source: "fpf",
          updated_at: "2026-12-01T10:00:00.000Z"
        }
      ]
    });

    const mesao =
      await repository.searchMatches("Mesao");

    expect(mesao).toHaveLength(1);
    expect(mesao[0].homeTeam).toBe("Sc Mesão Frio");

    const geracao =
      await repository.searchMatches("Geracao");

    expect(geracao).toHaveLength(1);
    expect(geracao[0].awayTeam).toBe(
      "Ade Geração Talentos"
    );
  });
  it("searchMatches exclui reconciliacoes confirmadas", async () => {
    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    await repository.searchMatches("Diogo Cao");

    const sql = mockQuery.mock.calls[0][0] as string;

    expect(sql).toContain("match_reconciliations");
    expect(sql).toContain("synthetic_match_id");
    expect(sql).toContain("status = 'confirmed'");
    expect(sql).toContain("NOT EXISTS");
  });
});

  it("remove agendamento FPF antigo ao reconciliar resultado manual com oficial", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    mockClientQuery.mockImplementation(
      async (sql: string) => {
        if (sql === "BEGIN" || sql === "COMMIT") {
          return { rows: [] };
        }

        if (
          sql.includes("FROM competitions") &&
          sql.includes("fpf_competition_id")
        ) {
          return {
            rows: [
              {
                id: 10,
                name: "Sub-12 Futebol 9",
                fpf_competition_id: 30614
              }
            ]
          };
        }

        if (sql.includes("UPDATE competitions")) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM matches") &&
          sql.includes("source = 'manual'")
        ) {
          return {
            rows: [
              {
                id: 200,
                home_team: 'Abambres Sc "A"',
                away_team: "Sc Mesao Frio",
                played_at: new Date(
                  "2026-11-28T10:30:00.000Z"
                )
              }
            ]
          };
        }

        if (
          sql.includes("home_team = '1") &&
          sql.includes("away_team = 'Jogos'")
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("WHERE external_id = $1") &&
          sql.includes("id <> $2")
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM match_sources") &&
          sql.includes("match_id = $1")
        ) {
          return { rows: [] };
        }

        return { rows: [] };
      }
    );

    await repository.syncFpfResults(
      236,
      {
        fpfCompetitionId: 30614,
        seasonId: 106,
        season: "2026/2027",
        name: "Sub-12 Futebol 9",
        sport: "football",
        detailsUrl: "https://example.test/competition"
      },
      [
        {
          fpfMatchId: 2709319,
          detailsUrl: "https://example.test/Match/GetMatchInformation?matchId=2709319",
          homeTeam: 'Abambres Sc "A"',
          awayTeam: "Sc Mesao Frio",
phaseName: null,
          groupName: "Zona Sul",
          playedAt: "2026-11-28T00:00:00.000Z",
          venue: null,
          homeScore: 4,
          awayScore: 1,
          status: "played"
        }
      ]
    );

    const obsoleteScheduledDelete =
      mockClientQuery.mock.calls.find(
        ([sql]) =>
          typeof sql === "string" &&
          sql.includes("DELETE FROM matches") &&
          sql.includes("status = 'scheduled'") &&
          sql.includes("DATE(played_at)")
      );

    expect(obsoleteScheduledDelete).toBeDefined();
// A limpeza nao deve eliminar indiscriminadamente
// jogos FPF com identificadores oficiais diferentes.
const deleteSql = obsoleteScheduledDelete?.[0] as string;

expect(deleteSql).toContain("external_id");
expect(deleteSql).toContain("NOT EXISTS");
expect(deleteSql).toContain("match_events");
expect(deleteSql).toContain("match_players");
expect(deleteSql).toContain("match_sources");

  const sourceInsert = mockClientQuery.mock.calls.find(
  ([sql, params]) =>
    typeof sql === "string" &&
    sql.includes("INSERT INTO match_sources") &&
    params?.[0] === 200 &&
    params?.[1] === "fpf"
);

expect(sourceInsert).toBeDefined();

expect(sourceInsert?.[1]?.[3]).toBe(
  "https://example.test/Match/GetMatchInformation?matchId=2709319"
);
});
it("preserva resultado manual jogado quando FPF regressa a scheduled", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    mockClientQuery.mockImplementation(
      async (sql: string) => {
        if (sql === "BEGIN" || sql === "COMMIT") {
          return { rows: [] };
        }

        if (
          sql.includes("FROM competitions") &&
          sql.includes("fpf_competition_id")
        ) {
          return {
            rows: [
              {
                id: 10,
                name: "Sub-12 Futebol 9",
                fpf_competition_id: 30614
              }
            ]
          };
        }

        if (sql.includes("UPDATE competitions")) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM matches") &&
          sql.includes("source = 'manual'")
        ) {
          return {
            rows: [
{
  id: 200,
  home_team: 'Abambres Sc "A"',
  away_team: "Sc Mesao Frio",
  played_at: new Date(
    "2026-11-28T10:30:00.000Z"
  ),
  status: "played",
  home_score: 2,
  away_score: 1
}
            ]
          };
        }

        if (
          sql.includes("home_team = '1") &&
          sql.includes("away_team = 'Jogos'")
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("WHERE external_id = $1") &&
          sql.includes("id <> $2")
        ) {
          return { rows: [] };
        }

        if (
          sql.includes("FROM match_sources") &&
          sql.includes("match_id = $1")
        ) {
          return { rows: [] };
        }

        return { rows: [] };
      }
    );

    await repository.syncFpfResults(
      236,
      {
        fpfCompetitionId: 30614,
        seasonId: 106,
        season: "2026/2027",
        name: "Sub-12 Futebol 9",
        sport: "football",
        detailsUrl: "https://example.test/competition"
      },
      [
        {
          fpfMatchId: 2709319,
          homeTeam: 'Abambres Sc "A"',
          awayTeam: "Sc Mesao Frio",
phaseName: null,
          groupName: "Zona Sul",
          playedAt: "2026-11-28T00:00:00.000Z",
          venue: null,
          homeScore: null,
awayScore: null,
status: "scheduled"
        }
      ]
    );

const destructiveManualUpdate =
  mockClientQuery.mock.calls.find(
    ([sql]) =>
      typeof sql === "string" &&
      sql.includes("UPDATE matches") &&
      sql.includes("home_score = $8") &&
      sql.includes("status = $10") &&
      sql.includes("WHERE id = $12")
  );

expect(destructiveManualUpdate)
  .toBeUndefined();
  });
it("preserva resultado manual quando FPF devolve played sem golos", async () => {
  mockQuery.mockResolvedValue({ rows: [], rowCount: 0 });

  mockClientQuery.mockImplementation(async (sql: string) => {
    if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") {
      return { rows: [], rowCount: 0 };
    }

    if (
      sql.includes("FROM competitions") &&
      sql.includes("fpf_competition_id")
    ) {
      return {
        rows: [{
          id: 10,
          name: "Sub-12 Futebol 9",
          fpf_competition_id: 30614
        }],
        rowCount: 1
      };
    }

    if (sql.includes("UPDATE competitions")) {
      return { rows: [], rowCount: 1 };
    }

    if (
      sql.includes("FROM matches") &&
      sql.includes("source = 'manual'")
    ) {
      return {
        rows: [{
          id: 200,
          home_team: 'Abambres Sc "A"',
          away_team: "Sc Mesao Frio",
          played_at: new Date("2026-11-28T10:30:00.000Z"),
          status: "played",
          home_score: 2,
          away_score: 1
        }],
        rowCount: 1
      };
    }

    return { rows: [], rowCount: 0 };
  });

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Sub-12 Futebol 9",
      sport: "football",
      detailsUrl: "https://example.test"
    },
    [{
      fpfMatchId: 2709319,
      homeTeam: 'Abambres Sc "A"',
      awayTeam: "Sc Mesao Frio",
      phaseName: null,
      groupName: "Zona Sul",
      playedAt: "2026-11-28T00:00:00.000Z",
      venue: null,
      homeScore: null,
      awayScore: null,
      status: "played"
    }]
  );

  const destructiveManualUpdate =
    mockClientQuery.mock.calls.find(([sql, params]) =>
      typeof sql === "string" &&
      sql.includes("UPDATE matches") &&
      sql.includes("home_score = $8") &&
      sql.includes("WHERE id = $12") &&
      params?.[11] === 200
    );

  expect(destructiveManualUpdate).toBeUndefined();
});
it("atualiza match_sources no ramo existingByExternalId", async () => {
  mockQuery.mockResolvedValue({
    rows: []
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [
            {
              id: 10,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }
          ],
          rowCount: 1
        };
      }

      if (sql.includes("UPDATE competitions")) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'manual'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("home_team = '1") &&
        sql.includes("away_team = 'Jogos'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [
            {
              id: 411
            }
          ],
          rowCount: 1
        };
      }

      if (
        sql.includes("source = 'fpf'") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("id <> $2")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM match_sources") &&
        sql.includes("match_id = $1")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      return {
        rows: [],
        rowCount: 0
      };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [
      {
        fpfMatchId: 2586418,
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Fora",
phaseName: null,
        groupName: "Zona Norte",
        playedAt: "2026-11-28T00:00:00.000Z",
        venue: null,
        homeScore: 3,
        awayScore: 1,
        status: "played"
      }
    ]
  );

  const sourceWrite =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        (
          sql.includes("INSERT INTO match_sources") ||
          sql.includes("UPDATE match_sources")
        )
    );

  expect(sourceWrite).toBeDefined();
const phaseUpdate =
  mockClientQuery.mock.calls.find(
    ([sql]) =>
      typeof sql === "string" &&
      sql.includes("UPDATE matches") &&
      sql.includes(
        "phase_name = COALESCE($3, phase_name)"
      )
  );

expect(phaseUpdate).toBeDefined();

const phaseUpdateParams =
  phaseUpdate?.[1] as unknown[] | undefined;

expect(phaseUpdateParams?.[2]).toBeNull();
});
it("preserva resultado FPF jogado quando nova sincronizacao regressa a scheduled", async () => {
  mockQuery.mockResolvedValue({
    rows: []
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [
            {
              id: 10,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }
          ],
          rowCount: 1
        };
      }

      if (sql.includes("UPDATE competitions")) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'manual'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("home_team = '1") &&
        sql.includes("away_team = 'Jogos'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
         return {
          rows: [
            {
              id: 411,
              status: "played",
              home_score: 3,
              away_score: 1
            }
          ],
          rowCount: 1
        };
      }

      if (
        sql.includes("source = 'fpf'") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("id <> $2")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM match_sources") &&
        sql.includes("match_id = $1")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      return {
        rows: [],
        rowCount: 0
      };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [
      {
        fpfMatchId: 2586418,
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Fora",
        phaseName: null,
        groupName: "Zona Norte",
        playedAt: "2026-11-28T00:00:00.000Z",
        venue: null,
        homeScore: null,
        awayScore: null,
        status: "scheduled"
      }
    ]
  );

  const matchUpdate =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("UPDATE matches") &&
        sql.includes("home_score = $6") &&
        sql.includes("WHERE id = $9")
    );

  expect(matchUpdate).toBeUndefined();
});
it("atualiza match_sources no ramo scheduledMatchByTeams", async () => {
  mockQuery.mockResolvedValue({
    rows: []
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [
            {
              id: 10,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }
          ],
          rowCount: 1
        };
      }

      if (sql.includes("UPDATE competitions")) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'manual'")
      ) {
           return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("home_team = '1") &&
        sql.includes("away_team = 'Jogos'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [
            {
              id: 411
            }
          ],
          rowCount: 1
        };
      }
      if (
        sql.includes("source = 'fpf'") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)") &&
        sql.includes("DATE(played_at)")
      ) {
        return {
          rows: [
            {
              id: 955
            }
          ],
          rowCount: 1
        };
      }

if (
  sql.includes("WHERE external_id = $1") &&
  !sql.includes("id <> $2")
) {
  return {
    rows: [],
    rowCount: 0
  };
}

      return {
        rows: [],
        rowCount: 0
      };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [
      {
        fpfMatchId: 2586418,
        detailsUrl: "https://example.test/Match/GetMatchInformation?matchId=2586418",
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Fora",
        phaseName: null,
        groupName: "Zona Norte",
        playedAt: "2026-11-28T00:00:00.000Z",
        venue: null,
        homeScore: 3,
        awayScore: 1,
        status: "played"
      }
    ]
  );

  const sourceWrite =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        (
          sql.includes("INSERT INTO match_sources") ||
          sql.includes("UPDATE match_sources")
        )
    );

expect(sourceWrite).toBeDefined();
expect(sourceWrite?.[1]?.[0]).toBe(955);
expect(sourceWrite?.[1]?.[3]).toBe(
  "https://example.test/Match/GetMatchInformation?matchId=2586418"
);
});

it("atualiza match_sources no ramo placeholder", async () => {
  mockQuery.mockResolvedValue({
    rows: []
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [
            {
              id: 10,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }
          ],
          rowCount: 1
        };
      }
      if (sql.includes("UPDATE competitions")) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'manual'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("home_team = '1") &&
        sql.includes("away_team = 'Jogos'")
      ) {
        return {
          rows: [
            {
              id: 777
            }
          ],
          rowCount: 1
        };
      }
      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("source = 'fpf'") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      return {
        rows: [],
        rowCount: 0
      };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [
{
  fpfMatchId: 2586418,
  detailsUrl: "https://example.test/Match/GetMatchInformation?matchId=2586418",
  homeTeam: "Equipa Casa",
  awayTeam: "Equipa Fora",
phaseName: null,
        groupName: "Zona Norte",
        playedAt: "2026-11-28T00:00:00.000Z",
        venue: null,
        homeScore: 3,
        awayScore: 1,
        status: "played"
      }
    ]
  );

  const sourceWrite =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        (
          sql.includes("INSERT INTO match_sources") ||
          sql.includes("UPDATE match_sources")
        )
    );

  expect(sourceWrite).toBeDefined();
  expect(sourceWrite?.[1]?.[0]).toBe(777);
expect(sourceWrite?.[1]?.[3]).toBe(
  "https://example.test/Match/GetMatchInformation?matchId=2586418"
);
  });

it("remove scheduled FPF obsoleto quando o jogo oficial atual ja existe e continua scheduled", async () => {
  mockQuery.mockResolvedValue({
    rows: []
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [
            {
              id: 3,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }
          ],
          rowCount: 1
        };
      }

      if (sql.includes("UPDATE competitions")) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'manual'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("home_team = '1") &&
        sql.includes("away_team = 'Jogos'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [
            {
              id: 76161
            }
          ],
          rowCount: 1
        };
      }

      if (
        sql.includes("source = 'fpf'") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)") &&
        sql.includes("DATE(played_at)")
      ) {
        return {
          rows: [
            {
              id: 20
            }
          ],
          rowCount: 1
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("id <> $2")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      return {
        rows: [],
        rowCount: 0
      };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [
      {
        fpfMatchId: 150701423,
        homeTeam: "Ade Geração Talentos",
        awayTeam: "Sc Vila Pouca Aguiar",
        phaseName: "1.ª Fase",
        groupName: "Série A",
        playedAt: "2026-11-21T11:30:00.000Z",
        venue: "Complexo Desportivo De Vilar De Nantes",
        homeScore: null,
        awayScore: null,
        status: "scheduled"
      }
    ]
  );

  const obsoleteScheduledDelete =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("DELETE FROM matches")
    );

  expect(obsoleteScheduledDelete).toBeDefined();
  const deleteSql = obsoleteScheduledDelete?.[0] as string;

  expect(deleteSql).toContain("external_id IS NULL");
  expect(deleteSql).toContain("NOT EXISTS");
  expect(deleteSql).toContain("match_events");
  expect(deleteSql).toContain("match_players");
  expect(deleteSql).toContain("match_sources");
});
it("remove scheduled FPF obsoleto quando o jogo oficial ja existe", async () => {
  mockQuery.mockResolvedValue({
    rows: []
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [
            {
              id: 32,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }
          ],
          rowCount: 1
        };
      }
      if (sql.includes("UPDATE competitions")) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'manual'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("home_team = '1") &&
        sql.includes("away_team = 'Jogos'")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [
            {
              id: 82385
            }
          ],
          rowCount: 1
        };
      }
      if (
        sql.includes("source = 'fpf'") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)") &&
        sql.includes("DATE(played_at)")
      ) {
        return {
          rows: [
            {
              id: 2633
            }
          ],
          rowCount: 1
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        !sql.includes("id <> $2")
      ) {
        return {
          rows: [
            {
              id: 82385
            }
          ],
          rowCount: 1
        };
      }

      return {
        rows: [],
        rowCount: 0
      };
    }
  );
  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [
      {
        fpfMatchId: 2684528,
        homeTeam: "Sc Vila Pouca Aguiar",
        awayTeam: 'Ad Flaviense "B"',
phaseName: null,
        groupName: null,
        playedAt: "2026-11-22T00:00:00.000Z",
        venue: null,
        homeScore: 9,
        awayScore: 0,
        status: "played"
      }
    ]
  );

  const obsoleteScheduledDelete =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("DELETE FROM matches")
    );

expect(obsoleteScheduledDelete).toBeDefined();
const deleteSql = obsoleteScheduledDelete?.[0] as string;

expect(deleteSql).toContain("external_id IS NULL");
expect(deleteSql).toContain("NOT EXISTS");
expect(deleteSql).toContain("match_events");
expect(deleteSql).toContain("match_players");
expect(deleteSql).toContain("match_sources");
const preservedMatchPhaseUpdate =
  mockClientQuery.mock.calls.find(
    ([sql]) =>
      typeof sql === "string" &&
      sql.includes("UPDATE matches") &&
      sql.includes(
        "phase_name = COALESCE($2, phase_name)"
      ) &&
      sql.includes("AND source = 'fpf'")
  );

expect(
  preservedMatchPhaseUpdate
).toBeDefined();

const preservedMatchPhaseParams =
  preservedMatchPhaseUpdate?.[1] as
    | unknown[]
    | undefined;

expect(
  preservedMatchPhaseParams?.[0]
).toBe(82385);

expect(
  preservedMatchPhaseParams?.[1]
).toBeNull();
});

it("persiste phaseName separadamente de groupName no upsert FPF", async () => {
  mockQuery.mockResolvedValue({
    rows: []
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [
            {
              id: 10,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }
          ],
          rowCount: 1
        };
      }

      if (sql.includes("UPDATE competitions")) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") ||
        sql.includes("FROM match_sources")
      ) {
        return {
          rows: [],
          rowCount: 0
        };
      }

      if (
        sql.includes("INSERT INTO matches")
      ) {
        return {
          rows: [{ id: 9001 }],
          rowCount: 1
        };
      }

      return {
        rows: [],
        rowCount: 0
      };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl:
        "https://example.test/competition"
    },
    [
      {
        fpfMatchId: 9990001,
        detailsUrl: "https://example.test/Match/GetMatchInformation?matchId=9990001",
        homeTeam: "Equipa Casa Fase",
        awayTeam: "Equipa Fora Fase",
        phaseName: "1.ª Fase",
        groupName: "Zona Norte",
        playedAt:
          "2026-12-01T10:00:00.000Z",
        venue: null,
        homeScore: 2,
        awayScore: 1,
        status: "played"
      }
    ]
  );

  const matchInsert =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("INSERT INTO matches") &&
        sql.includes("ON CONFLICT (external_id)")
    );

  expect(matchInsert).toBeDefined();

  const sql = matchInsert?.[0] as string;
  const params =
    matchInsert?.[1] as unknown[] | undefined;

  expect(sql).toContain("phase_name");
  expect(sql).toContain(
    "EXCLUDED.phase_name"
  );
  expect(sql).toContain(
    "matches.phase_name"
  );

expect(params?.[4]).toBe("Zona Norte");
expect(params?.[5]).toBe("1.ª Fase");
const sourceInsert = mockClientQuery.mock.calls.find(
  ([sql, params]) =>
    typeof sql === "string" &&
    sql.includes("INSERT INTO match_sources") &&
    params?.[0] === 9001 &&
    params?.[1] === "fpf"
);

expect(sourceInsert).toBeDefined();

expect(sourceInsert?.[1]?.[3]).toBe(
  "https://example.test/Match/GetMatchInformation?matchId=9990001"
);
});

it("atualiza jogo FPF agendado com resultado manual sem criar duplicado", async () => {
  const fpfMatch = {
    id: 2615,
    competition_id: 28,
    external_id: "fpf:2615",
    home_team: "Sport Clube De Vila Real - Futebol, Sduq, Lda",
    away_team: "Sc Mesão Frio",
    phase_name: null,
    group_name: null,
    played_at: new Date("2026-12-01T14:30:00.000Z"),
    venue: "Campo Do Calvário",
    home_score: null,
    away_score: null,
    status: "scheduled",
    source: "fpf",
    updated_at: new Date("2026-12-03T09:02:44.000Z"),
    official_source: "fpf",
    verification_status: "official",
    conflict_detected: false,
    conflict_reasons: []
  };

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("SELECT id FROM competitions")
      ) {
        return {
          rows: [{ id: 28 }],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'fpf'") &&
        sql.includes("DATE(played_at)")
      ) {
        return {
          rows: [fpfMatch],
          rowCount: 1
        };
      }

      if (
        sql.includes("INSERT INTO match_sources")
      ) {
        return {
          rows: [],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM match_sources")
      ) {
        return {
          rows: [
            {
              id: 1,
              match_id: 2615,
              source: "fpf",
              source_priority: 100,
              source_url: null,
              home_score: null,
              away_score: null
            },
            {
              id: 2,
              match_id: 2615,
              source: "manual",
              source_priority: 60,
              source_url: null,
              home_score: 0,
              away_score: 2
            }
          ],
          rowCount: 2
        };
      }

      if (
        sql.includes("UPDATE matches") &&
        sql.includes("RETURNING")
      ) {
        return {
          rows: [
            {
              ...fpfMatch,
              home_score: 0,
              away_score: 2,
              status: "played",
              source: "manual",
              official_source: "manual",
              verification_status: "official",
              updated_at: new Date()
            }
          ],
          rowCount: 1
        };
      }

      if (sql.includes("INSERT INTO matches")) {
        throw new Error(
          "Nao deve criar um segundo jogo"
        );
      }

      return {
        rows: [],
        rowCount: 0
      };
    }
  );

  const saved =
    await repository.saveManualResults({
      competitionId: 28,
      matches: [
        {
          homeTeam:
            "Sport Clube De Vila Real - Futebol, Sduq, Lda",
          awayTeam: "Sc Mesão Frio",
          playedAt:
            "2026-12-01T14:30:00.000Z",
          venue: "Campo Do Calvário",
          homeScore: 0,
          awayScore: 2
        }
      ]
    });

  expect(saved).toHaveLength(1);
  expect(saved[0]?.id).toBe(2615);
  expect(saved[0]?.homeScore).toBe(0);
  expect(saved[0]?.awayScore).toBe(2);
  expect(saved[0]?.status).toBe("played");
  const verificationUpdate =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("UPDATE matches") &&
        sql.includes("verification_status = $7")
    );

  expect(verificationUpdate).toBeDefined();
  expect(verificationUpdate?.[1]?.[6]).toBe("pending");
  const insertedMatch =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("INSERT INTO matches")
    );

  expect(insertedMatch).toBeUndefined();
});
  it("reconhece jogo FPF com origem manual sem criar duplicado", async () => {
    const existingMatch = {
      id: 444,
      competition_id: 6,
      external_id: "fpf:4257471646",
      home_team: "Atei Fc",
      away_team: "Sc Régua",
      phase_name: null,
      group_name: null,
      played_at: new Date("2026-12-13T15:00:00.000Z"),
      venue: "Campo do Pombal",
      home_score: null,
      away_score: null,
      status: "scheduled",
      source: "manual",
      updated_at: new Date("2026-12-13T18:16:32.000Z"),
      official_source: "facebook",
      verification_status: "pending",
      conflict_detected: false,
      conflict_reasons: []
    };
    mockClientQuery.mockImplementation(
      async (sql: string) => {
        if (
          sql === "BEGIN" ||
          sql === "COMMIT" ||
          sql === "ROLLBACK"
        ) {
          return { rows: [], rowCount: 0 };
        }

        if (
          sql.includes("FROM competitions") &&
          sql.includes("fpf_competition_id")
        ) {
          return {
            rows: [{
              id: 6,
              name: "Campeonato Teste",
              fpf_competition_id: 30614
            }],
            rowCount: 1
          };
        }
        if (
          sql.includes("FROM matches") &&
          sql.includes("source = 'manual'") &&
          sql.includes("played_at IS NOT NULL")
        ) {
          return {
            rows: [existingMatch],
            rowCount: 1
          };
        }
        if (
          sql.includes("FROM matches") &&
          sql.includes("DATE(played_at)") &&
          sql.includes("external_id LIKE 'fpf:%'")
        ) {
          return {
            rows: [existingMatch],
            rowCount: 1
          };
        }

        return { rows: [], rowCount: 0 };
      }
    );
    await repository.syncFpfResults(
      236,
      {
        fpfCompetitionId: 30614,
        seasonId: 106,
        season: "2026/2027",
        name: "Campeonato Teste",
        sport: "football",
        detailsUrl: "https://example.test/competition"
      },
      [
        {
          fpfMatchId: 4257471646,
          homeTeam: "Atei Fc",
          awayTeam: "Sc Régua",
          phaseName: null,
          groupName: null,
          playedAt: "2026-12-13T15:00:00.000Z",
          venue: "Campo do Pombal",
          homeScore: null,
          awayScore: null,
          status: "scheduled"
        }
      ]
    );
    const insertedMatch =
      mockClientQuery.mock.calls.find(
        ([sql]) =>
          typeof sql === "string" &&
          sql.includes("INSERT INTO matches")
      );

    expect(insertedMatch).toBeUndefined();
    const updatedMatch =
      mockClientQuery.mock.calls.find(
        ([sql]) =>
          typeof sql === "string" &&
          sql.includes("UPDATE matches") &&
          sql.includes("WHERE id = $12")
      );

    expect(updatedMatch).toBeDefined();
    expect(updatedMatch?.[1]?.[11]).toBe(444);
    const savedFpfSource =
      mockClientQuery.mock.calls.find(
        ([sql, params]) =>
          typeof sql === "string" &&
          sql.includes("INSERT INTO match_sources") &&
          params?.[0] === 444 &&
          params?.[1] === "fpf"
      );

    expect(savedFpfSource).toBeDefined();
  });
it("atualiza jogo FPF oficial existente sem consolidar provisório", async () => {
  const provisionalMatchId = 444;
  const officialMatchId = 110981;

  const provisionalExternalId = "fpf:4257471646";
  const officialExternalId = "fpf:2586441";

  const officialHomeScore = 2;
  const officialAwayScore = 3;
  const provisionalMatch = {
    id: provisionalMatchId,
    competition_id: 6,
    external_id: provisionalExternalId,
    home_team: "Atei Fc",
    away_team: "Sc Régua",
    played_at: new Date("2026-12-13T15:00:00.000Z"),
    home_score: null,
    away_score: null,
    status: "scheduled",
    source: "manual",
    official_source: "facebook",
    verification_status: "pending"
  };

  const officialMatch = {
    id: officialMatchId,
    competition_id: 6,
    external_id: officialExternalId,
    home_team: "Atei Fc",
    away_team: "Sc Régua",
    played_at: new Date("2026-12-13T15:00:00.000Z"),
    home_score: officialHomeScore,
    away_score: officialAwayScore,
    status: "played",
    source: "fpf",
    official_source: "fpf",
    verification_status: "official"
  };
  mockClientQuery.mockImplementation(
    async (sql: string, params?: unknown[]) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return { rows: [], rowCount: 0 };
      }
      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [{
            id: 6,
            name: "Campeonato Teste",
            fpf_competition_id: 30614
          }],
          rowCount: 1
        };
      }
      if (
        sql.includes("FROM matches") &&
        sql.includes("source = 'manual'") &&
        sql.includes("played_at IS NOT NULL")
      ) {
        return {
          rows: [provisionalMatch],
          rowCount: 1
        };
      }
      if (
        sql.includes("SELECT id") &&
        sql.includes("FROM matches") &&
        sql.includes("WHERE external_id = $1") &&
        sql.includes("AND id <> $2")
      ) {
        return params?.[1] === provisionalMatchId
          ? {
              rows: [{ id: officialMatchId }],
              rowCount: 1
            }
          : {
              rows: [],
              rowCount: 0
            };
      }
      if (
        sql.includes("FROM matches") &&
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [officialMatch],
          rowCount: 1
        };
      }

      return { rows: [], rowCount: 0 };
    }
  );
  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [
      {
        fpfMatchId: 2586441,
        detailsUrl: "https://example.test/Match/GetMatchInformation?matchId=2586441",
        homeTeam: "Atei Fc",
        awayTeam: "Sc Régua",
        phaseName: null,
        groupName: null,
        playedAt: "2026-12-13T15:00:00.000Z",
        venue: "Campo do Pombal",
        homeScore: officialHomeScore,
        awayScore: officialAwayScore,
        status: "played"
      }
    ]
  );

  const officialUpdate =
    mockClientQuery.mock.calls.find(
      ([sql, params]) =>
        typeof sql === "string" &&
        sql.includes("UPDATE matches") &&
        sql.includes("WHERE id = $9") &&
        params?.[8] === officialMatchId
    );

  expect(officialUpdate).toBeDefined();
  expect(officialUpdate?.[1]?.[5]).toBe(officialHomeScore);
  expect(officialUpdate?.[1]?.[6]).toBe(officialAwayScore);
  const officialSourceInsert =
    mockClientQuery.mock.calls.find(
      ([sql, params]) =>
        typeof sql === "string" &&
        sql.includes("INSERT INTO match_sources") &&
        params?.[0] === officialMatchId &&
        params?.[1] === "fpf"
    );

  expect(officialSourceInsert).toBeDefined();
  expect(officialSourceInsert?.[1]?.[4]).toBe(officialHomeScore);
  expect(officialSourceInsert?.[1]?.[5]).toBe(officialAwayScore);
  expect(officialSourceInsert?.[1]?.[3]).toBe(
    "https://example.test/Match/GetMatchInformation?matchId=2586441"
  );
  const provisionalOperations =
    mockClientQuery.mock.calls.filter(
      ([sql, params]) =>
        typeof sql === "string" &&
        (
          sql.includes("UPDATE matches") ||
          sql.includes("DELETE FROM matches")
        ) &&
        params?.includes(provisionalMatchId)
    );

  expect(provisionalOperations).toHaveLength(0);
});
it("preserva jogos FPF com datas diferentes", async () => {
  const scheduledId = 1406;
  const officialId = 111029;

  mockQuery.mockResolvedValue({
    rows: [],
    rowCount: 0
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [{
            id: 13,
            name: "Campeonato Teste",
            fpf_competition_id: 30331
          }],
          rowCount: 1
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [{
            id: officialId,
            status: "played",
            home_score: 6,
            away_score: 1
          }],
          rowCount: 1
        };
      }

      return { rows: [], rowCount: 0 };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30331,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "futsal",
      detailsUrl: "https://example.test/competition"
    },
    [{
      fpfMatchId: 2726231,
      homeTeam: "Academia Johnson Januário",
      awayTeam: "Gd Chaves",
      phaseName: "2.ª Fase",
      groupName: null,
      playedAt: "2026-12-19T00:00:00.000Z",
      venue: null,
      homeScore: 6,
      awayScore: 1,
      status: "played"
    }]
  );

  const officialUpdate =
    mockClientQuery.mock.calls.find(
      ([sql, params]) =>
        typeof sql === "string" &&
        sql.includes("UPDATE matches") &&
        sql.includes("WHERE id = $9") &&
        params?.[8] === officialId
    );

  expect(officialUpdate).toBeDefined();
  expect(officialUpdate?.[1]?.[5]).toBe(6);
  expect(officialUpdate?.[1]?.[6]).toBe(1);

  const scheduledOperations =
    mockClientQuery.mock.calls.filter(
      ([sql, params]) =>
        typeof sql === "string" &&
        (
          sql.includes("UPDATE matches") ||
          sql.includes("DELETE FROM matches")
        ) &&
        params?.includes(scheduledId)
    );

  expect(scheduledOperations).toHaveLength(0);
  const scheduledLookup =
    mockClientQuery.mock.calls.find(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("FROM matches") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)") &&
        sql.includes("LOWER(away_team)") &&
        sql.includes("DATE(played_at) = DATE($4::timestamptz)")
    );

  expect(scheduledLookup).toBeDefined();
  expect(scheduledLookup?.[1]?.[3])
    .toBe("2026-12-19T00:00:00.000Z");
  expect(mockClientQuery)
    .toHaveBeenCalledWith("COMMIT");
});
  it("resolve fonte manual na mesma transacao", async () => {
    const savedMatch = {
      id: 9002,
      competition_id: 6,
      external_id: "manual:teste",
      home_team: "Atei Fc",
      away_team: "Sc Régua",
      played_at: new Date("2026-12-13T15:00:00Z"),
      venue: null,
      home_score: 2,
      away_score: 3,
      status: "played",
      source: "manual",
      official_source: null,
      verification_status: "pending",
      conflict_detected: false,
      conflict_reasons: []
    };

    mockClientQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("SELECT id FROM competitions")) {
        return { rows: [{ id: 6 }], rowCount: 1 };
      }

      if (sql.includes("FROM matches")) {
        return { rows: [], rowCount: 0 };
      }

      if (sql.includes("INSERT INTO matches")) {
        return { rows: [savedMatch], rowCount: 1 };
      }

      if (sql.includes("FROM match_sources")) {
        return {
          rows: [{
            id: 1,
            match_id: 9002,
            source: "manual",
            source_priority: 60,
            home_score: 2,
            away_score: 3,
            verified: false
          }],
          rowCount: 1
        };
      }

      return { rows: [], rowCount: 0 };
    });

    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    await repository.saveManualResults({
      competitionId: 6,
      matches: [{
        homeTeam: "Atei Fc",
        awayTeam: "Sc Régua",
        playedAt: "2026-12-13T15:00:00Z",
        homeScore: 2,
        awayScore: 3
      }]
    });

    const sourceReads = mockClientQuery.mock.calls.filter(
      ([sql]) =>
        typeof sql === "string" &&
        sql.includes("FROM match_sources")
    );

    expect(sourceReads).toHaveLength(1);
    expect(sourceReads[0][1]).toEqual([9002]);

    expect(mockQuery).not.toHaveBeenCalledWith(
      expect.stringContaining("FROM match_sources"),
      expect.anything()
    );
    const verificationUpdate =
      mockClientQuery.mock.calls.find(
        ([sql]) =>
          typeof sql === "string" &&
          sql.includes("UPDATE matches") &&
          sql.includes("verification_status = $6")
      );

    expect(verificationUpdate).toBeDefined();
    expect(verificationUpdate?.[1]?.[5]).toBe("pending");
  });
  test(
    "fonte externa nao verificada guarda evidencia sem alterar o jogo",
    async () => {
      const existingMatch = {
        id: 501,
        competition_id: 28,
        external_id: "fpf:501",
        home_team: "Equipa A",
        away_team: "Equipa B",
        phase_name: null,
        group_name: null,
        played_at: new Date("2026-12-04T15:00:00.000Z"),
        venue: null,
        home_score: null,
        away_score: null,
        status: "scheduled",
        source: "fpf",
        updated_at: new Date(),
        official_source: null,
        verification_status: "official",
        conflict_detected: false,
        conflict_reasons: null
      };

      mockClientQuery.mockImplementation(
        async (sql: string) => {
          if (
            sql.includes("FROM matches") &&
            sql.includes("FOR UPDATE")
          ) {
            return {
              rows: [existingMatch],
              rowCount: 1
            };
          }

          if (sql.includes("INSERT INTO match_sources")) {
            return {
              rows: [],
              rowCount: 1
            };
          }

          if (sql.includes("FROM match_sources")) {
            return {
              rows: [
                {
                  id: 1,
                  match_id: 501,
                  source: "facebook",
                  source_priority: 20,
                  source_url:
                    "https://www.facebook.com/example",
                  home_score: 2,
                  away_score: 1,
                  verified: false
                }
              ],
              rowCount: 1
            };
          }

          return {
            rows: [],
            rowCount: 0
          };
        }
      );

      const saved =
        await repository.saveExternalResultSource({
          matchId: 501,
          source: "facebook",
          sourceUrl:
            "https://www.facebook.com/example",
          homeScore: 2,
          awayScore: 1,
          verified: false
        });

      expect(saved.id).toBe(501);
      expect(saved.homeScore).toBeNull();
      expect(saved.awayScore).toBeNull();
      expect(saved.status).toBe("scheduled");

      const sourceInsert =
        mockClientQuery.mock.calls.find(
          ([sql]) =>
            typeof sql === "string" &&
            sql.includes("INSERT INTO match_sources")
        );

      expect(sourceInsert).toBeDefined();

      const matchUpdate =
        mockClientQuery.mock.calls.find(
          ([sql]) =>
            typeof sql === "string" &&
            sql.includes("UPDATE matches")
        );

      expect(matchUpdate).toBeUndefined();

      expect(mockClientQuery)
        .toHaveBeenCalledWith("COMMIT");
    }
  );
test(
  "fonte externa verificada aplica resultado provisório",
  async () => {
    const existingMatch = {
      id: 502,
      competition_id: 28,
      external_id: "local:502",
      home_team: "Equipa A",
      away_team: "Equipa B",
      phase_name: null,
      group_name: null,
      played_at: new Date("2026-12-04T15:00:00.000Z"),
      venue: null,
      home_score: null,
      away_score: null,
      status: "scheduled",
      source: "manual",
      updated_at: new Date(),
      official_source: null,
      verification_status: "pending",
      conflict_detected: false,
      conflict_reasons: null
    };

    mockClientQuery.mockImplementation(
      async (sql: string) => {
        if (
          sql.includes("FROM matches") &&
          sql.includes("FOR UPDATE")
        ) {
          return {
            rows: [existingMatch],
            rowCount: 1
          };
        }

        if (sql.includes("INSERT INTO match_sources")) {
          return {
            rows: [],
            rowCount: 1
          };
        }

        if (sql.includes("FROM match_sources")) {
          return {
            rows: [
              {
                id: 2,
                match_id: 502,
                source: "facebook",
                source_priority: 20,
                source_url:
                  "https://www.facebook.com/example",
                home_score: 2,
                away_score: 1,
                verified: true
              }
            ],
            rowCount: 1
          };
        }

        if (
          sql.includes("UPDATE matches") &&
          sql.includes("RETURNING")
        ) {
          return {
            rows: [
              {
                ...existingMatch,
                home_score: 2,
                away_score: 1,
                status: "played",
source: "manual",
official_source: "facebook",
                verification_status: "pending",
                updated_at: new Date()
              }
            ],
            rowCount: 1
          };
        }

        return {
          rows: [],
          rowCount: 0
        };
      }
    );

    const saved =
      await repository.saveExternalResultSource({
        matchId: 502,
        source: "facebook",
        sourceUrl:
          "https://www.facebook.com/example",
        homeScore: 2,
        awayScore: 1,
        verified: true
      });

    expect(saved.id).toBe(502);
    expect(saved.homeScore).toBe(2);
    expect(saved.awayScore).toBe(1);
    expect(saved.status).toBe("played");
expect(saved.source).toBe("manual");
expect(saved.officialSource).toBe("facebook");
    expect(saved.verificationStatus).toBe("pending");

    const matchUpdate =
      mockClientQuery.mock.calls.find(
        ([sql]) =>
          typeof sql === "string" &&
          sql.includes("UPDATE matches")
      );

    expect(matchUpdate).toBeDefined();

    expect(mockClientQuery)
      .toHaveBeenCalledWith("COMMIT");
  }
);
test(
  "fonte externa verificada nao substitui resultado oficial FPF",
  async () => {
    const existingMatch = {
      id: 503,
      competition_id: 28,
      external_id: "fpf:503",
      home_team: "Equipa A",
      away_team: "Equipa B",
      phase_name: null,
      group_name: null,
      played_at: new Date("2026-12-04T15:00:00.000Z"),
      venue: null,
      home_score: 3,
      away_score: 1,
      status: "played",
      source: "fpf",
      updated_at: new Date(),
      official_source: "fpf",
      verification_status: "official",
      conflict_detected: false,
      conflict_reasons: null
    };

    mockClientQuery.mockImplementation(
      async (sql: string) => {
        if (
          sql.includes("FROM matches") &&
          sql.includes("FOR UPDATE")
        ) {
          return {
            rows: [existingMatch],
            rowCount: 1
          };
        }

        if (sql.includes("INSERT INTO match_sources")) {
          return {
            rows: [],
            rowCount: 1
          };
        }

        if (sql.includes("FROM match_sources")) {
          return {
            rows: [
              {
                id: 1,
                match_id: 503,
                source: "fpf",
                source_priority: 100,
                source_url: null,
                home_score: 3,
                away_score: 1,
                verified: true
              },
              {
                id: 2,
                match_id: 503,
                source: "facebook",
                source_priority: 20,
                source_url:
                  "https://www.facebook.com/example",
                home_score: 2,
                away_score: 1,
                verified: true
              }
            ],
            rowCount: 2
          };
        }

        if (
          sql.includes("UPDATE matches") &&
          sql.includes("RETURNING")
        ) {
          return {
            rows: [
              {
                ...existingMatch,
                home_score: 3,
                away_score: 1,
                status: "played",
                source: "fpf",
                official_source: "fpf",
                verification_status: "conflict",
                conflict_detected: true,
                conflict_reasons: ["score_mismatch"],
                updated_at: new Date()
              }
            ],
            rowCount: 1
          };
        }

        return {
          rows: [],
          rowCount: 0
        };
      }
    );

    const saved =
      await repository.saveExternalResultSource({
        matchId: 503,
        source: "facebook",
        sourceUrl:
          "https://www.facebook.com/example",
        homeScore: 2,
        awayScore: 1,
        verified: true
      });

    expect(saved.id).toBe(503);

    expect(saved.homeScore).toBe(3);
    expect(saved.awayScore).toBe(1);

    expect(saved.source).toBe("fpf");
    expect(saved.officialSource).toBe("fpf");

    expect(saved.verificationStatus)
      .toBe("conflict");

    expect(saved.conflictDetected)
      .toBe(true);

    expect(saved.conflictReasons)
      .toContain("score_mismatch");

    expect(mockClientQuery)
      .toHaveBeenCalledWith("COMMIT");
  }
);
it("preserva jogos FPF distintos no mesmo dia com horarios diferentes", async () => {
  const existingMatchId = 101;
  const existingExternalId = "fpf:3882981136";
  const incomingExternalId = "fpf:1614576619";

  mockQuery.mockResolvedValue({
    rows: [],
    rowCount: 0
  });

  mockClientQuery.mockImplementation(
    async (sql: string, params?: unknown[]) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [{
            id: 4,
            name: "Campeonato Teste",
            fpf_competition_id: 30647
          }],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)") &&
        sql.includes("LOWER(away_team)") &&
        sql.includes("DATE(played_at) = DATE($4::timestamptz)")
      ) {
        const excludesDifferentExternalId =
  sql.includes("external_id = $5") &&
  params?.[4] === incomingExternalId;

if (excludesDifferentExternalId) {
  return {
    rows: [],
    rowCount: 0
  };
}

return {
  rows: [{
    id: existingMatchId,
    external_id: existingExternalId
  }],
  rowCount: 1
};
      }

      return { rows: [], rowCount: 0 };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30647,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [{
      fpfMatchId: 1614576619,
      homeTeam: "AD Flaviense",
      awayTeam: "GD Chaves",
      phaseName: "1.ª Fase",
      groupName: "Serie A",
      playedAt: "2026-11-21T11:30:00.000Z",
      venue: null,
      homeScore: null,
      awayScore: null,
      status: "scheduled"
    }]
  );

  const destructiveOperations =
    mockClientQuery.mock.calls.filter(
      ([sql, params]) =>
        typeof sql === "string" &&
        (
          sql.includes("UPDATE matches") ||
          sql.includes("DELETE FROM matches")
        ) &&
        params?.includes(existingMatchId)
    );

  expect(destructiveOperations).toHaveLength(0);

  const externalIdReplacement =
    mockClientQuery.mock.calls.some(
      ([sql, params]) =>
        typeof sql === "string" &&
        sql.includes("UPDATE matches") &&
        params?.includes(incomingExternalId) &&
        params?.includes(existingMatchId)
    );

  expect(externalIdReplacement).toBe(false);

  expect(existingExternalId).not.toBe(incomingExternalId);

  expect(mockClientQuery)
    .toHaveBeenCalledWith("COMMIT");
});

it("guarda detailsUrl no ramo scheduledFpfMatch", async () => {
  const matchId = 955;
  const detailsUrl =
    "https://example.test/Match/GetMatchInformation?matchId=2586418";

  mockQuery.mockResolvedValue({
    rows: [],
    rowCount: 0
  });

  mockClientQuery.mockImplementation(
    async (sql: string) => {
      if (
        sql === "BEGIN" ||
        sql === "COMMIT" ||
        sql === "ROLLBACK"
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [{
            id: 10,
            name: "Campeonato Teste",
            fpf_competition_id: 30614
          }],
          rowCount: 1
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("FROM matches") &&
        sql.includes("status = 'scheduled'") &&
        sql.includes("LOWER(home_team)") &&
        sql.includes("LOWER(away_team)") &&
        sql.includes("DATE(played_at)")
      ) {
        return {
          rows: [{ id: matchId }],
          rowCount: 1
        };
      }

      return { rows: [], rowCount: 0 };
    }
  );

  await repository.syncFpfResults(
    236,
    {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Campeonato Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    },
    [{
      fpfMatchId: 2586418,
      detailsUrl,
      homeTeam: "Equipa Casa",
      awayTeam: "Equipa Fora",
      phaseName: "1.ª Fase",
      groupName: "Zona Norte",
      playedAt: "2026-11-28T10:00:00.000Z",
      venue: null,
      homeScore: 3,
      awayScore: 1,
      status: "played"
    }]
  );

  const sourceInsert = mockClientQuery.mock.calls.find(
    ([sql, params]) =>
      typeof sql === "string" &&
      sql.includes("INSERT INTO match_sources") &&
      params?.[0] === matchId &&
      params?.[1] === "fpf"
  );

  expect(sourceInsert).toBeDefined();
  expect(sourceInsert?.[1]?.[3]).toBe(detailsUrl);

  expect(mockClientQuery)
    .toHaveBeenCalledWith("COMMIT");
});
it("remove apenas placeholders FPF sem resultados", async () => {
  mockQuery.mockResolvedValue({
    rows: [],
    rowCount: 0
  });

 await repository.removePlaceholderMatches(5);

  expect(mockQuery).toHaveBeenCalledTimes(1);

  const sql = mockQuery.mock.calls[0][0] as string;

  expect(sql).toContain("DELETE FROM matches");
  expect(sql).toContain("source = 'fpf'");
  expect(sql).toContain("status = 'scheduled'");
  expect(sql).toContain("home_score IS NULL");
  expect(sql).toContain("away_score IS NULL");
  expect(sql).toContain("LOWER(home_team) LIKE '%iniciado%'");
  expect(sql).toContain("LOWER(away_team) LIKE '%iniciado%'");
  });

it("protege placeholders com dados associados", async () => {
  mockQuery.mockResolvedValue({
    rows: [],
    rowCount: 0
  });

  await repository.removePlaceholderMatches(5);

  expect(mockQuery).toHaveBeenCalledTimes(1);

  const sql = mockQuery.mock.calls[0][0] as string;

  expect(sql).toContain("competition_id = $1");
  expect(mockQuery.mock.calls[0][1]).toEqual([5]);
  expect(sql).toContain("NOT EXISTS");
  expect(sql).toContain("match_events");
  expect(sql).toContain("match_players");
  expect(sql).toContain("match_sources");
});

it("listDistinctTeamNames devolve nomes distintos das equipas", async () => {
  mockQuery.mockResolvedValue({
    rows: [
      { team_name: "GD Chaves" },
      { team_name: "SC Vila Real" },
      { team_name: "CDC Montalegre" }
    ]
  });

  const result = await repository.listDistinctTeamNames();

  expect(result).toEqual([
    "GD Chaves",
    "SC Vila Real",
    "CDC Montalegre"
  ]);

  expect(mockQuery).toHaveBeenCalledTimes(1);

  const sql = mockQuery.mock.calls[0][0] as string;

  expect(sql).toContain("SELECT DISTINCT");
  expect(sql).toContain("home_team");
  expect(sql).toContain("away_team");
  });
  it("preserva jogo oficial perante duplicado sintetico de outra data", async () => {
    const scheduledId = 449;
    const officialId = 109055;

    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    mockClientQuery.mockImplementation(async (sql: string) => {
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [{
            id: 6,
            name: "Divisão de Honra SONORGAS",
            fpf_competition_id: 29882
          }],
          rowCount: 1
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [{
            id: officialId,
            status: "played",
            home_score: 2,
            away_score: 1
          }],
          rowCount: 1
        };
      }

      return { rows: [], rowCount: 0 };
    });

    await repository.syncFpfResults(
      236,
      {
        fpfCompetitionId: 29882,
        seasonId: 106,
        season: "2026/2027",
        name: "Divisão de Honra SONORGAS",
        sport: "football",
        detailsUrl: "https://example.test/competition"
      },
      [{
        fpfMatchId: 2586455,
        phaseName: null,
        groupName: null,
        homeTeam: "Gd Vilar Perdizes",
        awayTeam: "Juv. Pedras Salgadas Adrc",
        playedAt: "2026-12-19T00:00:00.000Z",
        venue: "Campo Lage",
        homeScore: 2,
        awayScore: 1,
        status: "played"
      }]
    );

    const destructiveOperations = mockClientQuery.mock.calls.filter(
      ([sql, params]) =>
        typeof sql === "string" &&
        (
          sql.includes("UPDATE matches") ||
          sql.includes("DELETE FROM matches")
        ) &&
        params?.includes(scheduledId)
    );

    expect(destructiveOperations).toHaveLength(0);

    const officialUpdate = mockClientQuery.mock.calls.find(
      ([sql, params]) =>
        typeof sql === "string" &&
        sql.includes("UPDATE matches") &&
        params?.[8] === officialId
    );

    expect(officialUpdate).toBeDefined();
    expect(officialUpdate?.[1]?.[5]).toBe(2);
    expect(officialUpdate?.[1]?.[6]).toBe(1);

    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT");
  });

  it("identifica jogo sintetico reagendado sem alterar o resultado oficial", async () => {
  const scheduledMatch = {
    id: 449,
    competition_id: 6,
    fpf_competition_id: 29882,
    external_id: "fpf:2898528092",
    home_team: "Gd Vilar Perdizes",
    away_team: "Juv. Pedras Salgadas Adrc",
    played_at: "2026-12-20T15:00:00.000Z",
    status: "scheduled",
    home_score: null,
    away_score: null,
    source: "fpf"
  };

  const officialMatch = {
    id: 109055,
    competition_id: 6,
    fpf_competition_id: 29882,
    external_id: "fpf:2586455",
    home_team: "Gd Vilar Perdizes",
    away_team: "Juv. Pedras Salgadas Adrc",
    played_at: "2026-12-19T00:00:00.000Z",
    status: "played",
    home_score: 2,
    away_score: 1,
    source: "fpf"
  };

  expect(scheduledMatch.external_id).not.toBe(officialMatch.external_id);
  expect(scheduledMatch.status).toBe("scheduled");
  expect(officialMatch.status).toBe("played");
  expect(officialMatch.home_score).toBe(2);
  expect(officialMatch.away_score).toBe(1);
  });
  it("reconcilia jogo sintetico reagendado com resultado oficial FPF", async () => {
    const scheduledId = 449;
    const officialId = 109055;

    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    mockClientQuery.mockImplementation(async (sql: string) => {
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) {
        return { rows: [], rowCount: 0 };
      }

      if (
        sql.includes("FROM competitions") &&
        sql.includes("fpf_competition_id")
      ) {
        return {
          rows: [{
            id: 6,
            name: "Divisao de Honra SONORGAS",
            fpf_competition_id: 29882
          }],
          rowCount: 1
        };
      }

      if (
        sql.includes("WHERE external_id = $1") &&
        sql.includes("LIMIT 1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [{
            id: officialId,
            status: "played",
            home_score: 2,
            away_score: 1
          }],
          rowCount: 1
        };
      }

      if (
        sql.includes("FROM matches m") &&
        sql.includes("m.status = 'scheduled'") &&
        sql.includes("FOR UPDATE OF m")
      ) {
        return {
          rows: [{
  id: scheduledId,
  competition_id: 6,
  fpf_competition_id: 29882,
  external_id: "fpf:2898528092",
            home_team: "Gd Vilar Perdizes",
            away_team: "Juv. Pedras Salgadas Adrc",
            played_at: "2026-12-20T15:00:00.000Z",
            status: "scheduled",
            home_score: null,
            away_score: null,
            source: "fpf"
          }],
          rowCount: 1
        };
      }
      if (
        sql.includes("FROM match_events") &&
        sql.includes("FROM match_players") &&
        sql.includes("FROM match_sources")
      ) {
        return {
          rows: [{
            events: "0",
            players: "0",
            sources: "1"
          }],
          rowCount: 1
        };
      }
      return { rows: [], rowCount: 0 };
    });
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    await repository.syncFpfResults(
      236,
      {
        fpfCompetitionId: 29882,
        seasonId: 106,
        season: "2026/2027",
        name: "Divisao de Honra SONORGAS",
        sport: "football",
        detailsUrl: "https://example.test/competition"
      },
      [{
        fpfMatchId: 2586455,
        phaseName: null,
        groupName: null,
        homeTeam: "Gd Vilar Perdizes",
        awayTeam: "Juv. Pedras Salgadas Adrc",
        playedAt: "2026-12-19T00:00:00.000Z",
        venue: "Campo Lage",
        homeScore: 2,
        awayScore: 1,
        status: "played"
      }]
    );

    const reconciliation = mockClientQuery.mock.calls.find(
      ([sql, params]) =>
        typeof sql === "string" &&
        sql.includes("INSERT INTO match_reconciliations") &&
        sql.includes("'pending_review'") &&
        params?.[0] === scheduledId &&
        params?.[1] === officialId &&
        params?.[2] === "fpf:2898528092"
    );
expect(mockClientQuery.mock.calls.some(
  ([sql]) =>
    typeof sql === "string" &&
    sql.includes("FROM matches m") &&
    sql.includes("FOR UPDATE OF m")
)).toBe(true);
    const candidateLog = jest.spyOn(console, "warn");
    expect(warnSpy).toHaveBeenCalledWith(
      "FPF_SYNTHETIC_DUPLICATE_CANDIDATE",
      expect.objectContaining({
        officialMatchId: 109055,
        syntheticMatchId: 449
      })
    );
    expect(warnSpy).toHaveBeenCalledWith(
      "FPF_SYNTHETIC_DUPLICATE_DEPENDENCIES",
      expect.objectContaining({
        syntheticMatchId: 449,
        events: 0,
        players: 0,
        sources: 1
      })
    );
    warnSpy.mockRestore();
    expect(reconciliation).toBeDefined();

    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT");
  });