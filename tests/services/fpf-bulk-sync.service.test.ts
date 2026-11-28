const mockListFpfCompetitions = jest.fn();
const mockFetchFpfMatchesForCompetition = jest.fn();
const mockSyncFpfResults = jest.fn();
const mockRebuildStandings = jest.fn();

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

jest.mock("../../src/services/standings.service", () => ({
  rebuildStandings: mockRebuildStandings
}));

import {
  getFpfBulkSyncStatus,
  runFpfBulkSync
} from "../../src/services/fpf-bulk-sync.service";

describe("fpf-bulk-sync.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockRebuildStandings.mockResolvedValue(
      undefined
    );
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

    const result =
      await runFpfBulkSync(236, 106);

    expect(mockListFpfCompetitions)
      .toHaveBeenCalledWith(236, 106);

    expect(mockFetchFpfMatchesForCompetition)
      .toHaveBeenCalledTimes(2);

    expect(mockSyncFpfResults)
      .toHaveBeenCalledTimes(2);

    expect(mockRebuildStandings)
      .toHaveBeenCalledTimes(1);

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

    await Promise.resolve();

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
});