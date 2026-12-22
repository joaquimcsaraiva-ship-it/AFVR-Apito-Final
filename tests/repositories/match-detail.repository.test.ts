const mockQuery = jest.fn();
const mockRelease = jest.fn();

const mockClient = {
  query: mockQuery,
  release: mockRelease
};

const mockConnect = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    connect: mockConnect,
    query: mockQuery
  }
}));

import {
  findMatchIdByFpfMatchId,
  getMatchDetailCounts,
  getMatchDetails,
  listMatchIdsWithDetailsByCompetition,
  replaceMatchDetails
} from "../../src/repositories/match-detail.repository";

import type {
  FpfMatchDetail
} from "../../src/services/fpf-match-detail-parser.service";

describe("match-detail.repository", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockConnect.mockResolvedValue(mockClient);
  });

  it("substitui jogadores e eventos numa unica transacao", async () => {
    const detail: FpfMatchDetail = {
      homeTeam: "Sc MesÃ£o Frio",
      awayTeam: "Juv. Pedras Salgadas Adrc",
      homeFpfClubId: 3421,
      awayFpfClubId: 2711,
      homeScore: 2,
      awayScore: 1,
      playedAtText: "06-09-2026 17:00",
      venue: "Estadio Municipal De Mesao Frio",
      players: [
        {
          fpfPlayerId: 4534238,
          team: "home",
          role: "starter",
          shirtNumber: 2,
          name: "Daniel Pereira"
        }
      ],
      events: [
        {
          type: "goal",
          period: "second_half",
          minute: 53,
          addedTime: null,
          minuteLabel: "53'",
          playerName: "Rogerio Martins",
          playerInName: null,
          playerOutName: null,
          homeScore: 1,
          awayScore: 0,
          rawEventType: "/Images/icon-goal.png"
        }
      ]
    };

    mockQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: 123 }]
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ events: "0" }]
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ players: "0" }]
      })
      .mockResolvedValueOnce({})

      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({});

    const result = await replaceMatchDetails(
      123,
      detail
    );

    expect(result).toEqual({
      matchId: 123,
      playersSaved: 1,
      eventsSaved: 1
    });

    expect(mockConnect)
      .toHaveBeenCalledTimes(1);

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        1,
        "BEGIN"
      );

    expect(mockQuery.mock.calls[1][0])
      .toContain("FOR UPDATE");

    expect(mockQuery.mock.calls[1][1])
      .toEqual([123]);

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        5,
        "DELETE FROM match_events WHERE match_id = $1",
        [123]
      );

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        6,
        "DELETE FROM match_players WHERE match_id = $1",
        [123]
      );

    expect(mockQuery.mock.calls[6][0])
      .toContain("INSERT INTO match_players");

    expect(mockQuery.mock.calls[7][0])
      .toContain("INSERT INTO match_events");

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        9,
        "COMMIT"
      );

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });
  it("faz rollback quando o jogo nao existe", async () => {
    const detail: FpfMatchDetail = {
      homeTeam: "Equipa Casa",
      awayTeam: "Equipa Visitante",
      homeFpfClubId: 1,
      awayFpfClubId: 2,
      homeScore: 0,
      awayScore: 0,
      playedAtText: "10-12-2026 17:00",
      venue: "Campo de Teste",
      players: [],
      events: []
    };

    mockQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({
        rowCount: 0,
        rows: []
      })
      .mockResolvedValueOnce({});

    await expect(
      replaceMatchDetails(999, detail)
    ).rejects.toThrow(
      "O jogo 999"
    );

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        1,
        "BEGIN"
      );

    expect(mockQuery.mock.calls[1][0])
      .toContain("FOR UPDATE");

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        3,
        "ROLLBACK"
      );

    expect(mockQuery)
      .not.toHaveBeenCalledWith(
        "COMMIT"
      );

    expect(
      mockQuery.mock.calls.some(
        ([sql]) =>
          typeof sql === "string" &&
          (
            sql.includes("DELETE FROM match_events") ||
            sql.includes("DELETE FROM match_players") ||
            sql.includes("INSERT INTO match_players") ||
            sql.includes("INSERT INTO match_events")
          )
      )
    ).toBe(false);

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });
  it("faz rollback quando falha a gravacao de um jogador", async () => {
    const detail: FpfMatchDetail = {
      homeTeam: "Equipa Casa",
      awayTeam: "Equipa Visitante",
      homeFpfClubId: 1,
      awayFpfClubId: 2,
      homeScore: 1,
      awayScore: 0,
      playedAtText: "10-12-2026 17:00",
      venue: "Campo de Teste",
      players: [
        {
          fpfPlayerId: 1001,
          team: "home",
          role: "starter",
          shirtNumber: 9,
          name: "Jogador Teste"
        }
      ],
      events: []
    };

    mockQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: 321 }]
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ events: "0" }]
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ players: "0" }]
      })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(
        new Error("Falha no INSERT")
      )
      .mockResolvedValueOnce({});


    await expect(
      replaceMatchDetails(321, detail)
    ).rejects.toThrow(
      "Falha no INSERT"
    );

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        1,
        "BEGIN"
      );

    expect(mockQuery.mock.calls[1][0])
      .toContain("FOR UPDATE");

    expect(mockQuery.mock.calls[6][0])
      .toContain("INSERT INTO match_players");

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        8,
        "ROLLBACK"
      );

    expect(mockQuery)
      .not.toHaveBeenCalledWith(
        "COMMIT"
      );

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });

  it("faz rollback quando falha a gravacao de um evento", async () => {
    const detail: FpfMatchDetail = {
      homeTeam: "Equipa Casa",
      awayTeam: "Equipa Visitante",
      homeFpfClubId: 1,
      awayFpfClubId: 2,
      homeScore: 1,
      awayScore: 0,
      playedAtText: "10-12-2026 17:00",
      venue: "Campo de Teste",
      players: [
        {
          fpfPlayerId: 1001,
          team: "home",
          role: "starter",
          shirtNumber: 9,
          name: "Jogador Teste"
        }
      ],
      events: [
        {
          type: "goal",
          period: "second_half",
          minute: 53,
          addedTime: null,
          minuteLabel: "53'",
          playerName: "Jogador Teste",
          playerInName: null,
          playerOutName: null,
          homeScore: 1,
          awayScore: 0,
          rawEventType: "/Images/icon-goal.png"
        }
      ]
    };

    mockQuery
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: 456 }]
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ events: "0" }]
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ players: "0" }]
      })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(
        new Error("Falha no INSERT do evento")
      )
      .mockResolvedValueOnce({});

    await expect(
      replaceMatchDetails(456, detail)
    ).rejects.toThrow(
      "Falha no INSERT do evento"
    );

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        1,
        "BEGIN"
      );

    expect(mockQuery.mock.calls[6][0])
      .toContain("INSERT INTO match_players");

    expect(mockQuery.mock.calls[7][0])
      .toContain("INSERT INTO match_events");

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        9,
        "ROLLBACK"
      );

    expect(mockQuery)
      .not.toHaveBeenCalledWith(
        "COMMIT"
      );

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });
  it("encontra o jogo local pelo identificador FPF", async () => {
    mockQuery.mockResolvedValueOnce({
      rowCount: 1,
      rows: [
        {
          id: 322
        }
      ]
    });

    const matchId =
      await findMatchIdByFpfMatchId(2586317);

    expect(matchId).toBe(322);

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining("external_id = $1"),
        ["fpf:2586317"]
      );
  });

  it("devolve null quando o jogo FPF nao existe localmente", async () => {
    mockQuery.mockResolvedValueOnce({
      rowCount: 0,
      rows: []
    });

    const matchId =
      await findMatchIdByFpfMatchId(9999999);

    expect(matchId).toBeNull();

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining("external_id = $1"),
        ["fpf:9999999"]
      );
  });
  it("devolve as contagens dos detalhes existentes do jogo", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          players: 35,
          events: 20
        }
      ],
      rowCount: 1
    });

    const counts =
      await getMatchDetailCounts(322);

    expect(counts).toEqual({
      players: 35,
      events: 20
    });

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          "FROM matches"
        ),
        [322]
      );
  });

  it("devolve zero quando o jogo ainda nao tem detalhes", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          players: 0,
          events: 0
        }
      ],
      rowCount: 1
    });

    const counts =
      await getMatchDetailCounts(500);

    expect(counts).toEqual({
      players: 0,
      events: 0
    });

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          "FROM matches"
        ),
        [500]
      );
  });
  it("le jogadores e eventos de uma ficha existente", async () => {
    const player = {
      fpf_player_id: 4534238,
      team: "home",
      role: "starter",
      shirt_number: 2,
      name: "Daniel Pereira"
    };

    const event = {
      event_type: "goal",
      period: "second_half",
      minute: 53,
      added_time: null,
      minute_label: "53'",
      player_name: "Rogerio Martins",
      player_in_name: null,
      player_out_name: null,
      home_score: 1,
      away_score: 0,
      raw_event_type: "/Images/icon-goal.png"
    };

    mockQuery
      .mockResolvedValueOnce({
        rows: [player],
        rowCount: 1
      })
      .mockResolvedValueOnce({
        rows: [event],
        rowCount: 1
      });

    const result = await getMatchDetails(322);

    expect(mockQuery).toHaveBeenCalledTimes(2);

    expect(mockQuery.mock.calls[0][0])
      .toContain("FROM match_players");

    expect(mockQuery.mock.calls[1][0])
      .toContain("FROM match_events");

    expect(mockQuery.mock.calls[0][1])
      .toEqual([322]);

    expect(mockQuery.mock.calls[1][1])
      .toEqual([322]);

    expect(result).toEqual({
      matchId: 322,
      players: [
        {
          fpfPlayerId: 4534238,
          team: "home",
          role: "starter",
          shirtNumber: 2,
          name: "Daniel Pereira"
        }
      ],
      events: [
        {
          type: "goal",
          period: "second_half",
          minute: 53,
          addedTime: null,
          minuteLabel: "53'",
          playerName: "Rogerio Martins",
          playerInName: null,
          playerOutName: null,
          homeScore: 1,
          awayScore: 0,
          rawEventType: "/Images/icon-goal.png"
        }
      ]
    });
  });
  it("ordena a cronologia por parte minuto e compensacao", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [],
        rowCount: 0
      })
      .mockResolvedValueOnce({
        rows: [],
        rowCount: 0
      });

    await getMatchDetails(322);

    const sql = mockQuery.mock.calls[1][0];

    expect(sql).toContain("FROM match_events");
    expect(sql).toContain("ORDER BY");

    expect(sql).toMatch(
      /CASE period[\s\S]*WHEN 'first_half' THEN 0[\s\S]*WHEN 'second_half' THEN 1/
    );

    expect(sql).toContain("minute NULLS LAST");
    expect(sql).toContain("added_time NULLS FIRST");
    expect(sql).toContain("id");
  });
  it(
    "impede regressao de acontecimentos dentro da transacao",
    async () => {
      const detail: FpfMatchDetail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: 1,
        awayScore: 1,
        playedAtText: "14-12-2026 15:00",
        venue: "Campo de Teste",
        players: [
          {
            fpfPlayerId: 1001,
            team: "home",
            role: "starter",
            shirtNumber: 9,
            name: "Jogador Teste"
          }
        ],
        events: []
      };

      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 322 }]
        })
        .mockResolvedValueOnce({
          rows: [{ events: 12 }],
          rowCount: 1
        })
        .mockResolvedValueOnce({});

      await expect(
        replaceMatchDetails(322, detail)
      ).rejects.toThrow(
        "Ficha FPF incompleta"
      );

      expect(mockQuery.mock.calls[1][0])
        .toContain("FOR UPDATE");

      expect(mockQuery.mock.calls[2][0])
        .toContain("match_events");

      expect(
        mockQuery.mock.calls.some(
          ([sql]) =>
            typeof sql === "string" &&
            (
              sql.includes("DELETE FROM match_events") ||
              sql.includes("DELETE FROM match_players")
            )
        )
      ).toBe(false);

      expect(mockQuery)
        .toHaveBeenCalledWith("ROLLBACK");

      expect(mockQuery)
        .not.toHaveBeenCalledWith("COMMIT");

      expect(mockRelease)
        .toHaveBeenCalledTimes(1);
    }
  );
  it(
    "impede eliminar jogadores existentes com ficha sem jogadores",
    async () => {
      const detail: FpfMatchDetail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: 1,
        awayScore: 1,
        playedAtText: "14-12-2026 15:00",
        venue: "Campo de Teste",
        players: [],
        events: [
          {
            type: "goal",
            period: "first_half",
            minute: 20,
            addedTime: null,
            minuteLabel: "20'",
            playerName: "Jogador Teste",
            playerInName: null,
            playerOutName: null,
            homeScore: 1,
            awayScore: 0,
            rawEventType: "goal"
          }
        ]
      };

      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 322 }]
        })
        .mockResolvedValueOnce({
          rows: [{ events: 12 }],
          rowCount: 1
        })
        .mockResolvedValueOnce({
          rows: [{ players: 35 }],
          rowCount: 1
        });

      await expect(
        replaceMatchDetails(322, detail)
      ).rejects.toThrow("Ficha FPF incompleta");

      expect(
        mockQuery.mock.calls.some(
          ([sql]) =>
            typeof sql === "string" &&
            (
              sql.includes("DELETE FROM match_events") ||
              sql.includes("DELETE FROM match_players")
            )
        )
      ).toBe(false);

      expect(mockQuery)
        .toHaveBeenCalledWith("ROLLBACK");

      expect(mockQuery)
        .not.toHaveBeenCalledWith("COMMIT");

      expect(mockRelease)
        .toHaveBeenCalledTimes(1);
    }
  );
  it(
    "impede reducao parcial de jogadores existentes",
    async () => {
      const detail: FpfMatchDetail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: 1,
        awayScore: 1,
        playedAtText: "14-12-2026 15:00",
        venue: "Campo de Teste",
        players: Array.from(
          { length: 12 },
          (_, index) => ({
            fpfPlayerId: index + 1,
            team: "home" as const,
            role: "starter" as const,
            shirtNumber: index + 1,
            name: `Jogador ${index + 1}`
          })
        ),
        events: [
          {
            type: "goal",
            period: "first_half",
            minute: 20,
            addedTime: null,
            minuteLabel: "20'",
            playerName: "Jogador Teste",
            playerInName: null,
            playerOutName: null,
            homeScore: 1,
            awayScore: 0,
            rawEventType: "goal"
          }
        ]
      };

      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 322 }]
        })
        .mockResolvedValueOnce({
          rows: [{ events: 12 }],
          rowCount: 1
        })
        .mockResolvedValueOnce({
          rows: [{ players: 35 }],
          rowCount: 1
        })
        .mockResolvedValueOnce({});

      await expect(
        replaceMatchDetails(322, detail)
      ).rejects.toThrow("Ficha FPF incompleta");

      expect(
        mockQuery.mock.calls.some(
          ([sql]) =>
            typeof sql === "string" &&
            (
              sql.includes("DELETE FROM match_events") ||
              sql.includes("DELETE FROM match_players")
            )
        )
      ).toBe(false);

      expect(mockQuery)
        .toHaveBeenCalledWith("ROLLBACK");

      expect(mockQuery)
        .not.toHaveBeenCalledWith("COMMIT");
    }
  );
  it(
    "impede eliminar 10 acontecimentos existentes com ficha vazia",
    async () => {
      const detail: FpfMatchDetail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: 1,
        awayScore: 1,
        playedAtText: "14-12-2026 15:00",
        venue: "Campo de Teste",
        players: [],
        events: []
      };

      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 322 }]
        })
        .mockResolvedValueOnce({
          rows: [{ events: 10 }],
          rowCount: 1
        })
        .mockResolvedValueOnce({
          rows: [{ players: 0 }],
          rowCount: 1
        });

      await expect(
        replaceMatchDetails(322, detail)
      ).rejects.toThrow("Ficha FPF incompleta");

      expect(
        mockQuery.mock.calls.some(
          ([sql]) =>
            typeof sql === "string" &&
            (
              sql.includes("DELETE FROM match_events") ||
              sql.includes("DELETE FROM match_players")
            )
        )
      ).toBe(false);

      expect(mockQuery)
        .toHaveBeenCalledWith("ROLLBACK");

      expect(mockQuery)
        .not.toHaveBeenCalledWith("COMMIT");

      expect(mockRelease)
        .toHaveBeenCalledTimes(1);
    }
  );
  describe("listMatchIdsWithDetailsByCompetition", () => {
    it("devolve os identificadores dos jogos com detalhes", async () => {
      mockQuery.mockResolvedValueOnce({
        rowCount: 2,
        rows: [
          { id: "322" },
          { id: "433" }
        ]
      });

      const result =
        await listMatchIdsWithDetailsByCompetition(6);

      expect(result).toEqual([322, 433]);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining("SELECT m.id"),
        [6]
      );
    });

    it("rejeita identificadores de competicao invalidos", async () => {
      await expect(
        listMatchIdsWithDetailsByCompetition(0)
      ).rejects.toThrow(
        "Identificador de competição inválido."
      );

      expect(mockQuery).not.toHaveBeenCalled();
    });

    it("devolve lista vazia quando nao existem detalhes", async () => {
      mockQuery.mockResolvedValueOnce({
        rowCount: 0,
        rows: []
      });

      const result =
        await listMatchIdsWithDetailsByCompetition(6);

      expect(result).toEqual([]);
    });
  });
  describe("replaceMatchDetails - onlyIfEmpty", () => {
    const createDetail = (): FpfMatchDetail => ({
      homeTeam: "Equipa A",
      awayTeam: "Equipa B",
      homeFpfClubId: null,
      awayFpfClubId: null,
      homeScore: 1,
      awayScore: 0,
      playedAtText: null,
      venue: null,
      players: [],
      events: []
    });

    it.each([
      [1, 0],
      [0, 1],
      [2, 3]
    ])(
      "recusa substituir detalhes existentes (%i jogadores, %i eventos)",
      async (players, events) => {
        mockQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({
            rowCount: 1,
            rows: [{ id: 433 }]
          })
          .mockResolvedValueOnce({
            rows: [{ events: String(events) }]
          })
          .mockResolvedValueOnce({
            rows: [{ players: String(players) }]
          })
          .mockResolvedValueOnce({});

        await expect(
          replaceMatchDetails(
            433,
            createDetail(),
            { onlyIfEmpty: true }
          )
        ).rejects.toThrow();

        const queries = mockQuery.mock.calls.map(
          (call) => String(call[0])
        );

        expect(queries).toContain("ROLLBACK");

        expect(
          queries.some((query) =>
            /\bDELETE\s+FROM\b|\bINSERT\s+INTO\b/i.test(query)
          )
        ).toBe(false);

        expect(mockRelease).toHaveBeenCalledTimes(1);
      }
    );

    it("permite importar quando nao existem detalhes", async () => {
      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 433 }]
        })
        .mockResolvedValueOnce({
          rows: [{ events: "0" }]
        })
        .mockResolvedValueOnce({
          rows: [{ players: "0" }]
        });

      const result = await replaceMatchDetails(
        433,
        createDetail(),
        { onlyIfEmpty: true }
      );

      expect(result).toEqual({
        matchId: 433,
        playersSaved: 0,
        eventsSaved: 0
      });

      expect(mockQuery).toHaveBeenCalledWith("COMMIT");
      expect(mockRelease).toHaveBeenCalledTimes(1);
    });
  });

  describe("replaceMatchDetails - validacao de identidade", () => {
    const createDetail = (): FpfMatchDetail => ({
      homeTeam: "Sc Mesão Frio",
      awayTeam: "Mondinense Fc",
      homeFpfClubId: null,
      awayFpfClubId: null,
      homeScore: 1,
      awayScore: 2,
      playedAtText: null,
      venue: null,
      players: [],
      events: []
    });

    it.each([
      [
        "identificador FPF diferente",
        {
          external_id: "fpf:9999999",
          home_score: 1,
          away_score: 2
        }
      ],
      [
        "resultado da equipa da casa diferente",
        {
          external_id: "fpf:2586440",
          home_score: 3,
          away_score: 2
        }
      ],
      [
        "resultado da equipa visitante diferente",
        {
          external_id: "fpf:2586440",
          home_score: 1,
          away_score: 4
        }
      ]
    ])(
      "recusa importacao com %s",
      async (_description, matchData) => {
        mockQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({
            rowCount: 1,
            rows: [{
              id: 433,
              ...matchData
            }]
          })
          .mockResolvedValueOnce({});

        await expect(
          replaceMatchDetails(
            433,
            createDetail(),
            {
              onlyIfEmpty: true,
              expectedExternalId: "fpf:2586440",
              expectedHomeScore: 1,
              expectedAwayScore: 2
            }
          )
        ).rejects.toThrow("Importação recusada");

        const queries = mockQuery.mock.calls.map(
          (call) => String(call[0])
        );

        expect(queries).toContain("ROLLBACK");

        expect(
          queries.some((query) =>
            /\bDELETE\s+FROM\b|\bINSERT\s+INTO\b/i.test(query)
          )
        ).toBe(false);

        expect(mockRelease).toHaveBeenCalledTimes(1);
      }
    );
  });
  describe("replaceMatchDetails - estado e equipas", () => {
    const createDetail = (): FpfMatchDetail => ({
      homeTeam: "Sc Mesão Frio",
      awayTeam: "Mondinense Fc",
      homeFpfClubId: null,
      awayFpfClubId: null,
      homeScore: 1,
      awayScore: 2,
      playedAtText: null,
      venue: null,
      players: [],
      events: []
    });

    it.each([
      [
        "estado diferente",
        {
          status: "scheduled",
          home_team: "Sc Mesão Frio",
          away_team: "Mondinense Fc"
        }
      ],
      [
        "equipa da casa diferente",
        {
          status: "played",
          home_team: "Outra Equipa",
          away_team: "Mondinense Fc"
        }
      ],
      [
        "equipa visitante diferente",
        {
          status: "played",
          home_team: "Sc Mesão Frio",
          away_team: "Outra Equipa"
        }
      ]
    ])(
      "recusa importacao com %s",
      async (_description, matchData) => {
        mockQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({
            rowCount: 1,
            rows: [{
              id: 433,
              external_id: "fpf:2586440",
              home_score: 1,
              away_score: 2,
              ...matchData
            }]
          })
          .mockResolvedValueOnce({});

        await expect(
          replaceMatchDetails(
            433,
            createDetail(),
            {
              onlyIfEmpty: true,
              expectedExternalId: "fpf:2586440",
              expectedHomeScore: 1,
              expectedAwayScore: 2,
              expectedStatus: "played",
              expectedHomeTeam: "Sc Mesão Frio",
              expectedAwayTeam: "Mondinense Fc"
            }
          )
        ).rejects.toThrow("Importação recusada");

        const queries = mockQuery.mock.calls.map(
          (call) => String(call[0])
        );

        expect(queries).toContain("ROLLBACK");

        expect(
          queries.some((query) =>
            /\bDELETE\s+FROM\b|\bINSERT\s+INTO\b/i.test(query)
          )
        ).toBe(false);

        expect(mockRelease).toHaveBeenCalledTimes(1);
      }
    );
  });
  describe("replaceMatchDetails - requireLocalDatabase", () => {
    const createDetail = (): FpfMatchDetail => ({
      homeTeam: "Sc Mesão Frio",
      awayTeam: "Mondinense Fc",
      homeFpfClubId: null,
      awayFpfClubId: null,
      homeScore: 1,
      awayScore: 2,
      playedAtText: null,
      venue: null,
      players: [],
      events: []
    });

    it.each([
      ["servidor remoto", "afvr_resultados", "10.0.0.5", 5432],
      ["base diferente", "outra_base", "::1/128", 5432],
      ["porta diferente", "afvr_resultados", "::1/128", 5433]
    ])(
      "recusa %s",
      async (_description, database, host, port) => {
        mockQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({
            rows: [{
              database_name: database,
              server_address: host,
              server_port: port
            }]
          })
          .mockResolvedValueOnce({});

        await expect(
          replaceMatchDetails(
            433,
            createDetail(),
            { requireLocalDatabase: true }
          )
        ).rejects.toThrow("Importação recusada");

        const queries = mockQuery.mock.calls.map(
          (call) => String(call[0])
        );

        expect(queries).toContain("ROLLBACK");

        expect(
          queries.some((query) =>
            /\bDELETE\s+FROM\b|\bINSERT\s+INTO\b/i.test(query)
          )
        ).toBe(false);

        expect(mockRelease).toHaveBeenCalledTimes(1);
      }
    );

    it("aceita a ligacao local autorizada", async () => {
      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [{
            database_name: "afvr_resultados",
            server_address: "::1/128",
            server_port: 5432
          }]
        })
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 433 }]
        })
        .mockResolvedValueOnce({
          rows: [{ events: "0" }]
        })
        .mockResolvedValueOnce({
          rows: [{ players: "0" }]
        });

      const result = await replaceMatchDetails(
        433,
        createDetail(),
        {
          requireLocalDatabase: true,
          onlyIfEmpty: true
        }
      );

      expect(result).toEqual({
        matchId: 433,
        playersSaved: 0,
        eventsSaved: 0
      });

      expect(mockQuery).toHaveBeenCalledWith("COMMIT");
      expect(mockRelease).toHaveBeenCalledTimes(1);
    });
  });
  describe("replaceMatchDetails - requireIntegrationDatabase", () => {
    const createDetail = (): FpfMatchDetail => ({
      homeTeam: "Equipa Teste A",
      awayTeam: "Equipa Teste B",
      homeFpfClubId: null,
      awayFpfClubId: null,
      homeScore: 1,
      awayScore: 0,
      playedAtText: null,
      venue: null,
      players: [],
      events: []
    });

    it.each([
      ["base principal", "afvr_resultados", "::1/128", 5432],
      ["servidor remoto", "afvr_resultados_fpf_integration", "10.0.0.5", 5432],
      ["porta incorreta", "afvr_resultados_fpf_integration", "::1/128", 5433]
    ])(
      "recusa %s",
      async (_description, database, host, port) => {
        mockQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({
            rows: [{
              database_name: database,
              server_address: host,
              server_port: port
            }]
          })
          .mockResolvedValueOnce({});

        await expect(
          replaceMatchDetails(
            433,
            createDetail(),
            { requireIntegrationDatabase: true }
          )
        ).rejects.toThrow("Teste recusado");

        const queries = mockQuery.mock.calls.map(
          (call) => String(call[0])
        );

        expect(queries).toContain("ROLLBACK");

        expect(
          queries.some((query) =>
            /\bDELETE\s+FROM\b|\bINSERT\s+INTO\b/i.test(query)
          )
        ).toBe(false);

        expect(mockRelease).toHaveBeenCalledTimes(1);
      }
    );

    it("recusa ativar as duas protecoes simultaneamente", async () => {
      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({});

      await expect(
        replaceMatchDetails(
          433,
          createDetail(),
          {
            requireLocalDatabase: true,
            requireIntegrationDatabase: true
          }
        )
      ).rejects.toThrow("Operação recusada");

      expect(mockQuery).toHaveBeenCalledWith("ROLLBACK");
      expect(mockRelease).toHaveBeenCalledTimes(1);
    });

    it("aceita a base de integracao autorizada", async () => {
      mockQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [{
            database_name: "afvr_resultados_fpf_integration",
            server_address: "::1/128",
            server_port: 5432
          }]
        })
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 433 }]
        })
        .mockResolvedValueOnce({
          rows: [{ events: "0" }]
        })
        .mockResolvedValueOnce({
          rows: [{ players: "0" }]
        });

      const result = await replaceMatchDetails(
        433,
        createDetail(),
        {
          requireIntegrationDatabase: true,
          onlyIfEmpty: true
        }
      );

      expect(result).toEqual({
        matchId: 433,
        playersSaved: 0,
        eventsSaved: 0
      });

      expect(mockQuery).toHaveBeenCalledWith("COMMIT");
      expect(mockRelease).toHaveBeenCalledTimes(1);
    });
  });
});