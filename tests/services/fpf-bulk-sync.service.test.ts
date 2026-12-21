const mockListFpfCompetitions = jest.fn();
const mockFetchFpfMatchesForCompetition = jest.fn();
const mockSyncFpfResults = jest.fn();
const mockSyncFpfMatchDetailsBulk = jest.fn();
const mockRebuildStandings = jest.fn();
const mockAuditStandings = jest.fn();
const mockMarkSuccessfulSync = jest.fn();
const mockReleaseFpfSyncLock = jest.fn();
const mockTryAcquireFpfSyncLock = jest.fn();
const mockStartSyncRun = jest.fn();
const mockFinishSyncRun = jest.fn();
const mockRecordFinishedSyncRun = jest.fn();

jest.mock("../../src/services/fpf.service", () => ({
  listFpfCompetitions: mockListFpfCompetitions,
  fetchFpfMatchesForCompetition:
    mockFetchFpfMatchesForCompetition
}));

jest.mock(
  "../../src/repositories/result.repository",
  () => ({
    syncFpfResults: mockSyncFpfResults
  })
);
jest.mock(
  "../../src/services/fpf-match-detail-bulk-sync.service",
  () => ({
    syncFpfMatchDetailsBulk:
      mockSyncFpfMatchDetailsBulk
  })
);
jest.mock(
  "../../src/repositories/fpf-sync-lock.repository",
  () => ({
    tryAcquireFpfSyncLock:
      mockTryAcquireFpfSyncLock
  })
);

jest.mock("../../src/services/standings.service", () => ({
  rebuildStandings: mockRebuildStandings
}));
jest.mock("../../src/scripts/audit-standings", () => ({
  auditStandings: mockAuditStandings
}));
jest.mock(
  "../../src/repositories/sync-status.repository",
  () => ({
    markSuccessfulSync:
      mockMarkSuccessfulSync
  })
);
jest.mock(
  "../../src/repositories/sync-run-history.repository",
  () => ({
    startSyncRun: mockStartSyncRun,
    finishSyncRun: mockFinishSyncRun,
    recordFinishedSyncRun: mockRecordFinishedSyncRun
  })
);
import {
  getFpfBulkSyncStatus,
  runFpfBulkSync
} from "../../src/services/fpf-bulk-sync.service";

describe("fpf-bulk-sync.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
mockStartSyncRun.mockResolvedValue({
  id: 501
});

mockFinishSyncRun.mockResolvedValue({});

mockRecordFinishedSyncRun.mockResolvedValue({});
    mockSyncFpfMatchDetailsBulk.mockResolvedValue({
      total: 0,
      persisted: 0,
      skipped: 0,
      skippedIneligible: 0,
      skippedByBudget: 0,
      skippedBySync: 0,
      failed: 0,
      failures: []
    });
    mockReleaseFpfSyncLock.mockResolvedValue(
      undefined
    );

    mockTryAcquireFpfSyncLock.mockResolvedValue({
      release: mockReleaseFpfSyncLock
    });

    mockRebuildStandings.mockResolvedValue(
      undefined
    );
mockAuditStandings.mockResolvedValue({
  rows: [],
  divergentCompetitions: []
});
mockMarkSuccessfulSync.mockResolvedValue({
  source: "fpf",
  lastSuccessAt:
    new Date("2026-11-29T00:12:35.826Z"),
  competitionsSynced: 0,
  matchesSaved: 0,
  failed: 0,
  updatedAt:
    new Date("2026-11-29T00:12:35.826Z")
});
   });
  it("falha quando a auditoria encontra divergencias", async () => {
    const competition = {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Competicao auditada",
      sport: "football",
      detailsUrl: "https://example.test/audit"
    };

    mockListFpfCompetitions.mockResolvedValue([
      competition
    ]);

    mockFetchFpfMatchesForCompetition.mockResolvedValue({
      competition,
      matches: [],
      skipped: 0
    });

    mockSyncFpfResults.mockResolvedValue({
      localCompetitionId: 10,
      saved: 0
    });

    mockAuditStandings.mockResolvedValue({
      rows: [],
      divergentCompetitions: [
        {
          competition_id: 10,
          competition_name: "Competicao auditada",
          played_matches: 1,
          match_groups: 0,
          calculated_rows: 2,
          stored_rows: 2,
          standings_groups: 0,
          divergent_rows: 1,
          status: "DIVERGENCIAS"
        }
      ]
    });

    const result =
      await runFpfBulkSync(236, 106);

    expect(mockRebuildStandings)
      .toHaveBeenCalledTimes(1);

    expect(mockAuditStandings)
      .toHaveBeenCalledTimes(1);

    expect(result.state)
      .toBe("failed");

    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining(
          "auditoria das classificacoes"
        )
      ])
    );

    expect(mockMarkSuccessfulSync)
      .not
      .toHaveBeenCalled();
    expect(mockReleaseFpfSyncLock)
      .toHaveBeenCalledTimes(1);

  });

  it("sincroniza competicoes e reconstrói classificacoes", async () => {
    const competitions = [
      {
        fpfCompetitionId: 30614,
        seasonId: 106,
        season: "2026/2027",
        name: "Competicao A",
        sport: "football",
        detailsUrl: "https://example.test/a"
      },
      {
        fpfCompetitionId: 30615,
        seasonId: 106,
        season: "2026/2027",
        name: "Competicao B",
        sport: "football",
        detailsUrl: "https://example.test/b"
      }
    ];

    mockListFpfCompetitions
      .mockResolvedValue(competitions);

    mockFetchFpfMatchesForCompetition
      .mockResolvedValueOnce({
        competition: competitions[0],
        matches: [
          {
            fpfMatchId: 1001,
            homeTeam: "Equipa A",
            awayTeam: "Equipa B",
            groupName: "Zona Norte",
            playedAt:
              "2026-11-28T11:00:00.000Z",
            venue: null,
            homeScore: 2,
            awayScore: 1,
            status: "played"
          }
        ],
        skipped: 0
      })
      .mockResolvedValueOnce({
        competition: competitions[1],
        matches: [
          {
            fpfMatchId: 1002,
            homeTeam: "Equipa C",
            awayTeam: "Equipa D",
            groupName: null,
            playedAt:
              "2026-11-28T12:00:00.000Z",
            venue: null,
            homeScore: 0,
            awayScore: 0,
            status: "played"
          }
        ],
        skipped: 0
      });

    mockSyncFpfResults
      .mockResolvedValueOnce({
        localCompetitionId: 10,
        saved: 1
      })
      .mockResolvedValueOnce({
        localCompetitionId: 11,
        saved: 1
      });
    const budgetSnapshots: number[] = [];
    const consoleLogSpy = jest
      .spyOn(console, "log")
      .mockImplementation(() => {});

    try {


    mockSyncFpfMatchDetailsBulk
      .mockImplementation(
        async (_matches, budget) => {
          budgetSnapshots.push(budget.remaining);

          if (
            mockSyncFpfMatchDetailsBulk
              .mock.calls.length === 1
          ) {
            budget.remaining -= 3;
          }

          return {
            total: 0,
            persisted: 0,
            skipped: 0,
            skippedIneligible: 0,
            skippedByBudget: 0,
            skippedBySync: 0,
            failed: 0,
            failures: []
          };
        }
      );
    const result =
      await runFpfBulkSync(236, 106);

    expect(mockListFpfCompetitions)
      .toHaveBeenCalledWith(236, 106);

    expect(mockFetchFpfMatchesForCompetition)
      .toHaveBeenCalledTimes(2);

    expect(mockSyncFpfResults)
      .toHaveBeenCalledTimes(2);
    expect(mockSyncFpfMatchDetailsBulk)
      .toHaveBeenCalledTimes(2);

    expect(mockSyncFpfMatchDetailsBulk)
      .toHaveBeenNthCalledWith(
        1,
        expect.arrayContaining([
          expect.objectContaining({
            fpfMatchId: 1001
          })
        ]),
        expect.objectContaining({
          remaining: 7
        })
      );

    expect(mockSyncFpfMatchDetailsBulk)
      .toHaveBeenNthCalledWith(
        2,
        expect.arrayContaining([
          expect.objectContaining({
            fpfMatchId: 1002
          })
        ]),
        expect.objectContaining({
          remaining: 7
        })
      );

    const firstBudget =
      mockSyncFpfMatchDetailsBulk.mock.calls[0][1];

    const secondBudget =
      mockSyncFpfMatchDetailsBulk.mock.calls[1][1];

    expect(secondBudget).toBe(firstBudget);
    expect(budgetSnapshots).toEqual([10, 7]);
    const detailLogs = consoleLogSpy.mock.calls
      .filter(([message]) =>
        message === "FPF_MATCH_DETAILS_SYNC_SUMMARY"
      );

    expect(detailLogs).toHaveLength(2);

    expect(detailLogs[0][1]).toEqual(
      expect.objectContaining({
        competition: "Competicao A",
        total: 0,
        persisted: 0,
        skipped: 0,
        skippedIneligible: 0,
        skippedByBudget: 0,
        skippedBySync: 0,
        failed: 0,
        remainingBudget: 7
      })
    );

    expect(detailLogs[1][1]).toEqual(
      expect.objectContaining({
        competition: "Competicao B",
        total: 0,
        persisted: 0,
        skipped: 0,
        skippedIneligible: 0,
        skippedByBudget: 0,
        skippedBySync: 0,
        failed: 0,
        remainingBudget: 7
      })
    );
    expect(
      mockSyncFpfResults.mock.invocationCallOrder[0]
    ).toBeLessThan(
      mockSyncFpfMatchDetailsBulk
        .mock.invocationCallOrder[0]
    );

    expect(
      mockSyncFpfResults.mock.invocationCallOrder[1]
    ).toBeLessThan(
      mockSyncFpfMatchDetailsBulk
        .mock.invocationCallOrder[1]
    );

    expect(mockRebuildStandings)
      .toHaveBeenCalledTimes(1);
expect(mockAuditStandings)
  .toHaveBeenCalledTimes(1);
expect(mockMarkSuccessfulSync)
  .toHaveBeenCalledTimes(1);

expect(mockMarkSuccessfulSync)
  .toHaveBeenCalledWith(
    "fpf",
    2,
    2,
    0
  );
    expect(result).toMatchObject({
      state: "completed",
      associationId: 236,
      seasonId: 106,
      total: 2,
      completed: 2,
      competitionsSynced: 2,
      matchesSaved: 2,
      failed: 0
    });

    expect(
      getFpfBulkSyncStatus()
    ).toMatchObject({
      state: "completed",
      completed: 2,
      competitionsSynced: 2,
      matchesSaved: 2,
      failed: 0
    });
    expect(mockStartSyncRun)
      .toHaveBeenCalledTimes(1);

    expect(mockStartSyncRun)
      .toHaveBeenCalledWith("fpf");

    expect(mockFinishSyncRun)
      .toHaveBeenCalledTimes(1);

    expect(mockFinishSyncRun)
      .toHaveBeenCalledWith(
        501,
        "completed",
        2,
        2,
        0,
        null
      );

    expect(mockReleaseFpfSyncLock)
      .toHaveBeenCalledTimes(1);

    } finally {
      consoleLogSpy.mockRestore();
    }
  });
  it("regista falhas parciais das fichas FPF sem falhar a sincronizacao geral", async () => {
    const competition = {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Competicao Teste",
      sport: "football",
      detailsUrl: "https://example.test/competition"
    };

    mockListFpfCompetitions.mockResolvedValue([competition]);

    mockFetchFpfMatchesForCompetition.mockResolvedValue({
      competition,
      matches: [],
      skipped: 0
    });

    mockSyncFpfResults.mockResolvedValue({
      localCompetitionId: 10,
      saved: 0
    });

    mockSyncFpfMatchDetailsBulk.mockResolvedValue({
      total: 1,
      persisted: 0,
      skipped: 0,
      skippedIneligible: 0,
      skippedByBudget: 0,
      skippedBySync: 0,
      failed: 1,
      failures: [
        {
          fpfMatchId: 2586317,
          message: "Ficha FPF incompleta"
        }
      ]
    });

    const result = await runFpfBulkSync(236, 106);

    expect(result.state).toBe("completed");
    expect(result.failed).toBe(0);

    expect(result.matchDetailsFailed).toBe(1);
    expect(result.matchDetailErrors).toEqual([
      "2586317: Ficha FPF incompleta"
    ]);
  });

  it("impede duas sincronizacoes FPF em simultaneo", async () => {
    const competition = {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Competicao bloqueada",
      sport: "football",
      detailsUrl: "https://example.test/blocked"
    };

    mockListFpfCompetitions
      .mockResolvedValue([competition]);

    let resolveFetch:
      ((value: {
        competition: typeof competition;
        matches: [];
        skipped: number;
      }) => void) | undefined;

    const pendingFetch = new Promise<{
      competition: typeof competition;
      matches: [];
      skipped: number;
    }>(resolve => {
      resolveFetch = resolve;
    });

    mockFetchFpfMatchesForCompetition
      .mockReturnValue(pendingFetch);

    mockSyncFpfResults.mockResolvedValue({
      localCompetitionId: 10,
      saved: 0
    });

    const firstSync =
      runFpfBulkSync(236, 106);

    await new Promise<void>((resolve) =>
      setImmediate(resolve)
    );

    expect(
      getFpfBulkSyncStatus().state
    ).toBe("running");

    await expect(
      runFpfBulkSync(236, 106)
    ).rejects.toThrow(
      "Já existe uma sincronização FPF em curso."
    );

    resolveFetch?.({
      competition,
      matches: [],
      skipped: 0
    });

    const firstResult =
      await firstSync;

    expect(firstResult.state)
      .toBe("completed");

    expect(mockListFpfCompetitions)
      .toHaveBeenCalledTimes(1);

    expect(mockRebuildStandings)
      .toHaveBeenCalledTimes(1);
  });
  it("nao atualiza a ultima sincronizacao quando o processo falha", async () => {
    const competition = {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Competicao com falha",
      sport: "football",
      detailsUrl: "https://example.test/failed"
    };

    mockListFpfCompetitions
      .mockResolvedValue([competition]);

    mockFetchFpfMatchesForCompetition
      .mockResolvedValue({
        competition,
        matches: [],
        skipped: 0
      });

    mockSyncFpfResults.mockResolvedValue({
      localCompetitionId: 10,
      saved: 0
    });

    mockRebuildStandings.mockRejectedValue(
      new Error(
        "Falha ao reconstruir classificacoes"
      )
    );

    const result =
      await runFpfBulkSync(
        236,
        106
      );

    expect(result.state)
      .toBe("failed");

    expect(mockMarkSuccessfulSync)
      .not
      .toHaveBeenCalled();
  });
  it("marca a sincronizacao como falhada quando todas as competicoes falham", async () => {
    const competition = {
      fpfCompetitionId: 30614,
      seasonId: 106,
      season: "2026/2027",
      name: "Competicao com falha",
      sport: "football",
      detailsUrl: "https://example.test/failed"
    };

    mockListFpfCompetitions
      .mockResolvedValue([competition]);

    mockFetchFpfMatchesForCompetition
      .mockRejectedValue(
        new Error("Falha ao obter jogos da competicao")
      );

    const result =
      await runFpfBulkSync(236, 106);

    expect(result).toMatchObject({
      state: "failed",
      total: 1,
      completed: 1,
      competitionsSynced: 0,
      matchesSaved: 0,
      failed: 1
    });

    expect(mockMarkSuccessfulSync)
      .not
      .toHaveBeenCalled();
  });
  it("impede sincronizacao quando outro processo possui o lock", async () => {
    mockTryAcquireFpfSyncLock.mockResolvedValue(
      null
    );

    await expect(
      runFpfBulkSync(236, 106)
    ).rejects.toThrow(
      "Já existe uma sincronização FPF em curso noutro processo."
    );

    expect(mockListFpfCompetitions)
      .not
      .toHaveBeenCalled();

    expect(mockReleaseFpfSyncLock)
      .not
      .toHaveBeenCalled();
  });
  it(
    "nao falha a sincronizacao principal quando o lote de fichas falha",
    async () => {
      const competition = {
        fpfCompetitionId: 30614,
        seasonId: 106,
        season: "2026/2027",
        name: "Competicao com fichas",
        sport: "football" as const,
        detailsUrl: "https://example.test/details"
      };

      const matches = [
        {
          fpfMatchId: 1001,
          detailsUrl: "https://fpf.test/match/1001",
          homeTeam: "Equipa A",
          awayTeam: "Equipa B",
          phaseName: null,
          groupName: null,
          playedAt:
            "2026-12-14T12:00:00.000Z",
          venue: null,
          homeScore: 2,
          awayScore: 1,
          status: "played" as const
        }
      ];

      mockListFpfCompetitions
        .mockResolvedValue([competition]);

      mockFetchFpfMatchesForCompetition
        .mockResolvedValue({
          competition,
          matches,
          skipped: 0
        });

      mockSyncFpfResults
        .mockResolvedValue({
          localCompetitionId: 10,
          saved: 1
        });

      mockSyncFpfMatchDetailsBulk
        .mockRejectedValue(
          new Error(
            "Falha nas fichas detalhadas"
          )
        );

      const result =
        await runFpfBulkSync(
          236,
          106
        );

      expect(mockSyncFpfResults)
        .toHaveBeenCalledTimes(1);

      expect(mockSyncFpfMatchDetailsBulk)
        .toHaveBeenCalledWith(
          matches,
          expect.objectContaining({
            remaining: 10
          })
        );

      expect(mockRebuildStandings)
        .toHaveBeenCalledTimes(1);

      expect(mockAuditStandings)
        .toHaveBeenCalledTimes(1);

      expect(result).toMatchObject({
        state: "completed",
        total: 1,
        completed: 1,
        competitionsSynced: 1,
        matchesSaved: 1,
        failed: 0
      });
    }
  );
  it("finaliza o historico quando o catalogo FPF falha", async () => {
    mockListFpfCompetitions.mockRejectedValue(
      new Error("Falha ao consultar catalogo FPF")
    );

    await expect(
      runFpfBulkSync(236, 106)
    ).rejects.toThrow(
      "Falha ao consultar catalogo FPF"
    );

    expect(mockStartSyncRun)
      .toHaveBeenCalledTimes(1);

    expect(mockFinishSyncRun)
      .toHaveBeenCalledTimes(1);

    expect(mockFinishSyncRun)
      .toHaveBeenCalledWith(
        501,
        "failed",
        0,
        0,
        1,
        "Falha ao consultar catalogo FPF"
      );

    expect(mockReleaseFpfSyncLock)
      .toHaveBeenCalledTimes(1);
    expect(getFpfBulkSyncStatus().state)
      .toBe("failed");
  });
  it("liberta o bloqueio quando a finalizacao do historico falha", async () => {
    mockListFpfCompetitions.mockResolvedValue([]);

    mockFinishSyncRun.mockRejectedValue(
      new Error("Falha ao finalizar historico")
    );

    await expect(
      runFpfBulkSync(236, 106)
    ).rejects.toThrow(
      "Falha ao finalizar historico"
    );

    expect(mockStartSyncRun)
      .toHaveBeenCalledTimes(1);

    expect(mockFinishSyncRun)
      .toHaveBeenCalledTimes(1);

    expect(mockReleaseFpfSyncLock)
      .toHaveBeenCalledTimes(1);
  });
  it("liberta o bloqueio quando a criacao do historico falha", async () => {
    mockStartSyncRun.mockRejectedValue(
      new Error("Falha ao iniciar historico")
    );

    await expect(
      runFpfBulkSync(236, 106)
    ).rejects.toThrow(
      "Falha ao iniciar historico"
    );

    expect(mockStartSyncRun)
      .toHaveBeenCalledTimes(1);

    expect(mockFinishSyncRun)
      .not.toHaveBeenCalled();

    expect(mockListFpfCompetitions)
      .not.toHaveBeenCalled();

    expect(mockReleaseFpfSyncLock)
      .toHaveBeenCalledTimes(1);
  });
});
