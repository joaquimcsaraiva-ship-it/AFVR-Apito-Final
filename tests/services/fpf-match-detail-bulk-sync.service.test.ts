const mockSyncFpfMatchDetail = jest.fn();
const mockCheckFpfMatchDetailEligibility = jest.fn();

jest.mock(
  "../../src/services/fpf-match-detail-sync.service",
  () => ({
    syncFpfMatchDetail:
      mockSyncFpfMatchDetail
  })
);

jest.mock(
  "../../src/services/fpf-match-detail-eligibility.service",
  () => ({
    checkFpfMatchDetailEligibility:
      mockCheckFpfMatchDetailEligibility
  })
);
import {
  syncFpfMatchDetailsBulk
} from "../../src/services/fpf-match-detail-bulk-sync.service";

import type {
  FpfMatch
} from "../../src/services/fpf.service";

describe(
  "fpf-match-detail-bulk-sync.service",
  () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it(
      "isola falhas por jogo e reporta persistidos ignorados e falhados",
      async () => {
        const matches: FpfMatch[] = [
          {
            fpfMatchId: 2586317,
            detailsUrl:
              "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=2586317",
            homeTeam: "Equipa A",
            awayTeam: "Equipa B",
            phaseName: null,
            groupName: null,
            playedAt:
              "2026-09-06T17:00:00.000Z",
            venue: null,
            homeScore: 2,
            awayScore: 1,
            status: "played"
          },
          {
            fpfMatchId: 123456789,
            homeTeam: "Equipa C",
            awayTeam: "Equipa D",
            phaseName: null,
            groupName: null,
            playedAt:
              "2026-12-14T15:00:00.000Z",
            venue: null,
            homeScore: null,
            awayScore: null,
            status: "scheduled"
          },
          {
            fpfMatchId: 9999999,
            detailsUrl:
              "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=9999999",
            homeTeam: "Equipa E",
            awayTeam: "Equipa F",
            phaseName: null,
            groupName: null,
            playedAt:
              "2026-12-14T16:00:00.000Z",
            venue: null,
            homeScore: 1,
            awayScore: 0,
            status: "played"
          }
        ];

mockCheckFpfMatchDetailEligibility
  .mockResolvedValueOnce({
    eligible: true,
    reason: "missing_details",
    matchId: 322,
    players: 0,
    events: 0
  })
  .mockResolvedValueOnce({
    eligible: true,
    reason: "missing_details",
    matchId: 400,
    players: 0,
    events: 0
  })
  .mockResolvedValueOnce({
    eligible: true,
    reason: "missing_details",
    matchId: 500,
    players: 0,
    events: 0
  });

        mockSyncFpfMatchDetail
          .mockResolvedValueOnce({
            matchId: 322,
            fpfMatchId: 2586317,
            playersSaved: 35,
            eventsSaved: 20
          })
          .mockResolvedValueOnce({
            fpfMatchId: 123456789,
            status: "skipped",
            reason: "missing_details_url"
          })
          .mockRejectedValueOnce(
            new Error("FPF indisponível")
          );

        const result =
          await syncFpfMatchDetailsBulk(
            matches
          );

        expect(mockSyncFpfMatchDetail)
          .toHaveBeenCalledTimes(3);

        expect(
          mockSyncFpfMatchDetail
            .mock.calls
            .map(([match]) => match.fpfMatchId)
        ).toEqual([
          2586317,
          123456789,
          9999999
        ]);

        expect(result).toEqual({
          total: 3,
          persisted: 1,
          skipped: 1,
          skippedIneligible: 0,
          skippedByBudget: 0,
          skippedBySync: 1,
          failed: 1,
          failures: [
            {
              fpfMatchId: 9999999,
              message: "FPF indisponível"
            }
          ]
        });
      }
    );

    it(
    "continua a processar os jogos seguintes quando uma ficha falha",
    async () => {
      const matches: FpfMatch[] = [
        {
          fpfMatchId: 1111111,
          detailsUrl:
            "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=1111111",
          homeTeam: "Equipa A",
          awayTeam: "Equipa B",
          phaseName: null,
          groupName: null,
          playedAt:
            "2026-12-14T15:00:00.000Z",
          venue: null,
          homeScore: 1,
          awayScore: 0,
          status: "played"
        },
        {
          fpfMatchId: 2222222,
          detailsUrl:
            "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=2222222",
          homeTeam: "Equipa C",
          awayTeam: "Equipa D",
          phaseName: null,
          groupName: null,
          playedAt:
            "2026-12-14T16:00:00.000Z",
          venue: null,
          homeScore: 2,
          awayScore: 1,
          status: "played"
        }
      ];
      mockCheckFpfMatchDetailEligibility
        .mockResolvedValueOnce({
          eligible: true,
          reason: "missing_details",
          matchId: 600,
          players: 0,
          events: 0
        })
        .mockResolvedValueOnce({
          eligible: true,
          reason: "missing_details",
          matchId: 500,
          players: 0,
          events: 0
        });

      mockSyncFpfMatchDetail
        .mockRejectedValueOnce(
          new Error("Erro na primeira ficha")
        )
        .mockResolvedValueOnce({
          matchId: 500,
          fpfMatchId: 2222222,
          playersSaved: 22,
          eventsSaved: 8
        });

      const result =
        await syncFpfMatchDetailsBulk(
          matches
        );

      expect(mockSyncFpfMatchDetail)
        .toHaveBeenCalledTimes(2);

      expect(
        mockSyncFpfMatchDetail
          .mock.calls
          .map(([match]) => match.fpfMatchId)
      ).toEqual([
        1111111,
        2222222
      ]);

      expect(result).toEqual({
        total: 2,
        persisted: 1,
        skipped: 0,
        skippedIneligible: 0,
        skippedByBudget: 0,
        skippedBySync: 0,
        failed: 1,
        failures: [
          {
            fpfMatchId: 1111111,
            message:
              "Erro na primeira ficha"
          }
        ]
      });
    }
  );
  it(
    "consulta elegibilidade antes de sincronizar detalhes",
    async () => {
      const matches: FpfMatch[] = [
        {
          fpfMatchId: 2586317,
          detailsUrl: "https://fpf.test/match/2586317",
          homeTeam: "Equipa A",
          awayTeam: "Equipa B",
          phaseName: null,
          groupName: null,
          playedAt: "2026-12-14T15:00:00.000Z",
          venue: null,
          homeScore: 2,
          awayScore: 1,
          status: "played"
        },
        {
          fpfMatchId: 2000001,
          detailsUrl: "https://fpf.test/match/2000001",
          homeTeam: "Equipa C",
          awayTeam: "Equipa D",
          phaseName: null,
          groupName: null,
          playedAt: "2026-12-14T16:00:00.000Z",
          venue: null,
          homeScore: 1,
          awayScore: 0,
          status: "played"
        },
        {
          fpfMatchId: 2000002,
          detailsUrl: "https://fpf.test/match/2000002",
          homeTeam: "Equipa E",
          awayTeam: "Equipa F",
          phaseName: null,
          groupName: null,
          playedAt: "2026-12-20T15:00:00.000Z",
          venue: null,
          homeScore: null,
          awayScore: null,
          status: "scheduled"
        }
      ];

      mockCheckFpfMatchDetailEligibility
        .mockResolvedValueOnce({
          eligible: true,
          reason: "missing_details",
          matchId: 322,
          players: 0,
          events: 0
        })
        .mockResolvedValueOnce({
          eligible: false,
          reason: "details_already_present",
          matchId: 400,
          players: 35,
          events: 20
        })
        .mockResolvedValueOnce({
          eligible: false,
          reason: "not_played"
        });

      mockSyncFpfMatchDetail
        .mockResolvedValueOnce({
          matchId: 322,
          fpfMatchId: 2586317,
          playersSaved: 35,
          eventsSaved: 20
        });

      const result =
        await syncFpfMatchDetailsBulk(
          matches
        );

      expect(
        mockCheckFpfMatchDetailEligibility
      ).toHaveBeenCalledTimes(3);

      expect(mockSyncFpfMatchDetail)
        .toHaveBeenCalledTimes(1);

      expect(mockSyncFpfMatchDetail)
        .toHaveBeenCalledWith(
          matches[0]
        );

      expect(result).toEqual({
        total: 3,
        persisted: 1,
        skipped: 2,
        skippedIneligible: 2,
        skippedByBudget: 0,
        skippedBySync: 0,
        failed: 0,
        failures: []
      });
    }
  );

  it(
    "respeita o limite de tentativas incluindo falhas",
    async () => {
      const matches = [1001, 1002, 1003].map(
        (fpfMatchId) => ({
          fpfMatchId,
          detailsUrl:
            `https://fpf.test/match/${fpfMatchId}`,
          homeTeam: "Equipa A",
          awayTeam: "Equipa B",
          phaseName: null,
          groupName: null,
          playedAt: "2026-12-14T15:00:00.000Z",
          venue: null,
          homeScore: 1,
          awayScore: 0,
          status: "played" as const
        })
      );

      mockCheckFpfMatchDetailEligibility
        .mockResolvedValue({
          eligible: true,
          reason: "missing_details",
          matchId: 500,
          players: 0,
          events: 0
        });

      mockSyncFpfMatchDetail
        .mockRejectedValueOnce(
          new Error("Falha temporaria")
        )
        .mockResolvedValue({
          matchId: 500,
          fpfMatchId: 1002,
          playersSaved: 22,
          eventsSaved: 8
        });

      const budget = {
        remaining: 2
      };

      const result =
        await syncFpfMatchDetailsBulk(
          matches,
          budget
        );

      expect(mockSyncFpfMatchDetail)
        .toHaveBeenCalledTimes(2);

      expect(budget.remaining).toBe(0);

      expect(result.failed).toBe(1);
      expect(result.persisted).toBe(1);
      expect(result.skipped).toBe(1);
      expect(result.skippedIneligible).toBe(0);
      expect(result.skippedByBudget).toBe(1);
      expect(result.skippedBySync).toBe(0);
    }
  );
});
