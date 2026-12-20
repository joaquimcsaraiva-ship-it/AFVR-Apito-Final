const mockFindMatchIdByFpfMatchId = jest.fn();
const mockGetMatchDetailCounts = jest.fn();

jest.mock(
  "../../src/repositories/match-detail.repository",
  () => ({
    findMatchIdByFpfMatchId:
      mockFindMatchIdByFpfMatchId,
    getMatchDetailCounts:
      mockGetMatchDetailCounts
  })
);

import {
  checkFpfMatchDetailEligibility
} from "../../src/services/fpf-match-detail-eligibility.service";

import type {
  FpfMatch
} from "../../src/services/fpf.service";

function createMatch(
  overrides: Partial<FpfMatch> = {}
): FpfMatch {
  return {
    fpfMatchId: 2586317,
    detailsUrl: "https://fpf.test/match/2586317",
    homeTeam: "Equipa Casa",
    awayTeam: "Equipa Fora",
    phaseName: null,
    groupName: null,
    playedAt: "2026-09-06T17:00:00.000Z",
    venue: null,
    homeScore: 2,
    awayScore: 1,
    status: "played",
    ...overrides
  };
}

describe(
  "fpf-match-detail-eligibility.service",
  () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it(
      "considera elegivel jogo realizado com detailsUrl e sem detalhes locais",
      async () => {
        const match = createMatch();

        mockFindMatchIdByFpfMatchId
          .mockResolvedValue(322);

        mockGetMatchDetailCounts
          .mockResolvedValue({
            players: 0,
            events: 0
          });

        const result =
          await checkFpfMatchDetailEligibility(
            match
          );

        expect(
          mockFindMatchIdByFpfMatchId
        ).toHaveBeenCalledWith(2586317);

        expect(mockGetMatchDetailCounts)
          .toHaveBeenCalledWith(322);

        expect(result).toEqual({
          eligible: true,
          reason: "missing_details",
          matchId: 322,
          players: 0,
          events: 0
        });
      }
    );

    it(
      "nao considera elegivel jogo ainda agendado",
      async () => {
        const match = createMatch({
          status: "scheduled",
          homeScore: null,
          awayScore: null
        });

        const result =
          await checkFpfMatchDetailEligibility(
            match
          );

        expect(
          mockFindMatchIdByFpfMatchId
        ).not.toHaveBeenCalled();

        expect(mockGetMatchDetailCounts)
          .not.toHaveBeenCalled();

        expect(result).toEqual({
          eligible: false,
          reason: "not_played"
        });
      }
    );

    it(
      "nao considera elegivel jogo sem detailsUrl",
      async () => {
        const match = createMatch({
          detailsUrl: undefined
        });

        const result =
          await checkFpfMatchDetailEligibility(
            match
          );

        expect(
          mockFindMatchIdByFpfMatchId
        ).not.toHaveBeenCalled();

        expect(mockGetMatchDetailCounts)
          .not.toHaveBeenCalled();

        expect(result).toEqual({
          eligible: false,
          reason: "missing_details_url"
        });
      }
    );

    it(
      "nao considera elegivel jogo que ja possui detalhes locais",
      async () => {
        const match = createMatch();

        mockFindMatchIdByFpfMatchId
          .mockResolvedValue(322);

        mockGetMatchDetailCounts
          .mockResolvedValue({
            players: 35,
            events: 20
          });

        const result =
          await checkFpfMatchDetailEligibility(
            match
          );

        expect(
          mockFindMatchIdByFpfMatchId
        ).toHaveBeenCalledWith(2586317);

        expect(mockGetMatchDetailCounts)
          .toHaveBeenCalledWith(322);

        expect(result).toEqual({
          eligible: false,
          reason: "details_already_present",
          matchId: 322,
          players: 35,
          events: 20
        });
      }
    );
    it(
      "identifica ficha com jogadores mas sem acontecimentos",
      async () => {
        const match = createMatch();

        mockFindMatchIdByFpfMatchId
          .mockResolvedValue(322);

        mockGetMatchDetailCounts
          .mockResolvedValue({
            players: 35,
            events: 0
          });

        const result =
          await checkFpfMatchDetailEligibility(match);

        expect(result).toEqual({
          eligible: false,
          reason: "details_already_present",
          matchId: 322,
          players: 35,
          events: 0
        });
      }
    );
     it(
      "nao considera elegivel jogo que ainda nao existe localmente",
      async () => {
        const match = createMatch();

        mockFindMatchIdByFpfMatchId
          .mockResolvedValue(null);

        const result =
          await checkFpfMatchDetailEligibility(
            match
          );

        expect(
          mockFindMatchIdByFpfMatchId
        ).toHaveBeenCalledWith(2586317);

        expect(mockGetMatchDetailCounts)
          .not.toHaveBeenCalled();

        expect(result).toEqual({
          eligible: false,
          reason: "match_not_found"
        });
      }
    );
  }
);
