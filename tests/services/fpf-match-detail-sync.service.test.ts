const mockFetchFpfMatchDetail = jest.fn();
const mockPersistParsedFpfMatchDetail = jest.fn();

jest.mock(
  "../../src/services/fpf.service",
  () => ({
    fetchFpfMatchDetail:
      mockFetchFpfMatchDetail
  })
);

jest.mock(
  "../../src/services/fpf-match-detail.service",
  () => ({
    persistParsedFpfMatchDetail:
      mockPersistParsedFpfMatchDetail
  })
);

import {
  syncFpfMatchDetail
} from "../../src/services/fpf-match-detail-sync.service";

import type {
  FpfMatch
} from "../../src/services/fpf.service";

import type {
  FpfMatchDetail
} from "../../src/services/fpf-match-detail-parser.service";

describe("fpf-match-detail-sync.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it(
    "obtem e persiste a ficha detalhada de um jogo FPF com detailsUrl",
    async () => {
      const match: FpfMatch = {
        fpfMatchId: 2586317,
        detailsUrl:
          "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=2586317",
        homeTeam: "Sc Mesão Frio",
        awayTeam: "Juv. Pedras Salgadas Adrc",
        phaseName: null,
        groupName: null,
        playedAt:
          "2026-09-06T17:00:00.000Z",
        venue:
          "Estadio Municipal De Mesao Frio",
        homeScore: 2,
        awayScore: 1,
        status: "played"
      };

      const detail: FpfMatchDetail = {
        homeTeam: "Sc Mesão Frio",
        awayTeam:
          "Juv. Pedras Salgadas Adrc",
        homeFpfClubId: 3421,
        awayFpfClubId: 2711,
        homeScore: 2,
        awayScore: 1,
        playedAtText:
          "06-09-2026 17:00",
        venue:
          "Estadio Municipal De Mesao Frio",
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
            playerName:
              "Rogerio Martins",
            playerInName: null,
            playerOutName: null,
            homeScore: 1,
            awayScore: 0,
            rawEventType:
              "/Images/icon-goal.png"
          }
        ]
      };

      mockFetchFpfMatchDetail
        .mockResolvedValue(detail);

      mockPersistParsedFpfMatchDetail
        .mockResolvedValue({
          matchId: 322,
          fpfMatchId: 2586317,
          playersSaved: 35,
          eventsSaved: 20
        });

      const result =
        await syncFpfMatchDetail(match);

      expect(mockFetchFpfMatchDetail)
        .toHaveBeenCalledTimes(1);

      expect(mockFetchFpfMatchDetail)
        .toHaveBeenCalledWith(
          match.detailsUrl
        );

      expect(
        mockPersistParsedFpfMatchDetail
      ).toHaveBeenCalledTimes(1);

      expect(
        mockPersistParsedFpfMatchDetail
      ).toHaveBeenCalledWith(
        2586317,
        detail
      );

      expect(result).toEqual({
        matchId: 322,
        fpfMatchId: 2586317,
        playersSaved: 35,
        eventsSaved: 20
      });
    }
  );
  it(
    "ignora jogo sem detailsUrl sem consultar nem persistir ficha FPF",
    async () => {
      const match: FpfMatch = {
        fpfMatchId: 123456789,
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Fora",
        phaseName: null,
        groupName: "Zona Norte",
        playedAt:
          "2026-12-14T15:00:00.000Z",
        venue: null,
        homeScore: null,
        awayScore: null,
        status: "scheduled"
      };

      const result =
        await syncFpfMatchDetail(match);

      expect(mockFetchFpfMatchDetail)
        .not.toHaveBeenCalled();

      expect(
        mockPersistParsedFpfMatchDetail
      ).not.toHaveBeenCalled();

      expect(result).toEqual({
        fpfMatchId: 123456789,
        status: "skipped",
        reason: "missing_details_url"
      });
    }
  );
  it(
    "propaga falha no fetch sem tentar persistir a ficha FPF",
    async () => {
      const match: FpfMatch = {
        fpfMatchId: 2586317,
        detailsUrl:
          "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=2586317",
        homeTeam: "Sc Mesão Frio",
        awayTeam: "Juv. Pedras Salgadas Adrc",
        phaseName: null,
        groupName: null,
        playedAt:
          "2026-09-06T17:00:00.000Z",
        venue:
          "Estadio Municipal De Mesao Frio",
        homeScore: 2,
        awayScore: 1,
        status: "played"
      };

      mockFetchFpfMatchDetail
        .mockRejectedValue(
          new Error("FPF indisponível")
        );

      await expect(
        syncFpfMatchDetail(match)
      ).rejects.toThrow(
        "FPF indisponível"
      );

      expect(mockFetchFpfMatchDetail)
        .toHaveBeenCalledTimes(1);

      expect(mockFetchFpfMatchDetail)
        .toHaveBeenCalledWith(
          match.detailsUrl
        );

      expect(
        mockPersistParsedFpfMatchDetail
      ).not.toHaveBeenCalled();
    }
  );
});