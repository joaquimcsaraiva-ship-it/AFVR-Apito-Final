const mockParseFpfMatchDetail = jest.fn();
const mockFindMatchIdByFpfMatchId = jest.fn();
const mockReplaceMatchDetails = jest.fn();

jest.mock(
  "../../src/services/fpf-match-detail-parser.service",
  () => ({
    parseFpfMatchDetail: mockParseFpfMatchDetail
  })
);

jest.mock(
  "../../src/repositories/match-detail.repository",
  () => ({
    findMatchIdByFpfMatchId:
      mockFindMatchIdByFpfMatchId,
    replaceMatchDetails:
      mockReplaceMatchDetails
  })
);

import {
  persistFpfMatchDetail,
  persistParsedFpfMatchDetail
} from "../../src/services/fpf-match-detail.service";

import type {
  FpfMatchDetail
} from "../../src/services/fpf-match-detail-parser.service";

describe("fpf-match-detail.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it(
    "interpreta e persiste a ficha FPF no jogo local correspondente",
    async () => {
      const html = "<html>ficha FPF</html>";

      const detail = {
        homeTeam: "Sc Mesão Frio",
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

      mockParseFpfMatchDetail
        .mockReturnValue(detail);

      mockFindMatchIdByFpfMatchId
        .mockResolvedValue(322);
      mockReplaceMatchDetails
        .mockRejectedValue(
          new Error(
            "Ficha FPF incompleta: acontecimentos existentes seriam eliminados."
          )
        );

      mockReplaceMatchDetails
        .mockResolvedValue({
          matchId: 322,
          playersSaved: 35,
          eventsSaved: 20
        });

      const result =
        await persistFpfMatchDetail(
          2586317,
          html
        );

      expect(mockParseFpfMatchDetail)
        .toHaveBeenCalledWith(html);

      expect(mockFindMatchIdByFpfMatchId)
        .toHaveBeenCalledWith(2586317);

      expect(mockReplaceMatchDetails)
        .toHaveBeenCalledWith(
          322,
          detail,
          {
            onlyIfEmpty: true,
            expectedExternalId: "fpf:2586317",
            expectedStatus: "played"
          }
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
    "falha sem persistir quando o jogo FPF nao existe localmente",
    async () => {
      const html = "<html>ficha FPF</html>";

      const detail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: 1,
        awayScore: 0,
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

      mockParseFpfMatchDetail
        .mockReturnValue(detail);

      mockFindMatchIdByFpfMatchId
        .mockResolvedValue(null);

      await expect(
        persistFpfMatchDetail(
          9999999,
          html
        )
      ).rejects.toThrow(
        "O jogo FPF 9999999"
      );

      expect(mockParseFpfMatchDetail)
        .toHaveBeenCalledWith(html);

      expect(mockFindMatchIdByFpfMatchId)
        .toHaveBeenCalledWith(9999999);

      expect(mockReplaceMatchDetails)
        .not.toHaveBeenCalled();
    }
  );
  it(
    "nao apaga detalhes existentes quando a ficha FPF vem vazia",
    async () => {
      const html = "<html>ficha FPF vazia</html>";

      const detail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: null,
        awayScore: null,
        playedAtText: null,
        venue: null,
        players: [],
        events: []
      };

      mockParseFpfMatchDetail
        .mockReturnValue(detail);

      mockFindMatchIdByFpfMatchId
        .mockResolvedValue(322);

      await expect(
        persistFpfMatchDetail(
          2586317,
          html
        )
      ).rejects.toThrow(
        "Ficha FPF sem jogadores nem eventos"
      );

      expect(mockParseFpfMatchDetail)
        .toHaveBeenCalledWith(html);

       expect(mockFindMatchIdByFpfMatchId)
        .not.toHaveBeenCalled();

      expect(mockReplaceMatchDetails)
        .not.toHaveBeenCalled();
    }
  );
  it(
    "persiste uma ficha FPF ja interpretada sem voltar a executar o parser",
    async () => {
            const detail: FpfMatchDetail = {
        homeTeam: "Sc Mesão Frio",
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

      mockFindMatchIdByFpfMatchId
        .mockResolvedValue(322);

      mockReplaceMatchDetails
        .mockResolvedValue({
          matchId: 322,
          playersSaved: 35,
          eventsSaved: 20
        });

      const result =
        await persistParsedFpfMatchDetail(
          2586317,
          detail
        );

      expect(mockParseFpfMatchDetail)
        .not.toHaveBeenCalled();

      expect(mockFindMatchIdByFpfMatchId)
        .toHaveBeenCalledWith(2586317);

      expect(mockReplaceMatchDetails)
        .toHaveBeenCalledWith(
          322,
          detail,
          {
            onlyIfEmpty: true,
            expectedExternalId: "fpf:2586317",
            expectedStatus: "played"
          }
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
    "nao substitui acontecimentos existentes por uma ficha sem eventos",
    async () => {
      const detail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: 2,
        awayScore: 1,
        playedAtText: "14-12-2026 15:00",
        venue: "Campo de Teste",
        players: [
          {
            fpfPlayerId: 1001,
            team: "home" as const,
            role: "starter" as const,
            shirtNumber: 9,
            name: "Jogador Teste"
          }
        ],
        events: []
      };

      mockFindMatchIdByFpfMatchId
        .mockResolvedValue(322);
      mockReplaceMatchDetails
        .mockRejectedValue(
          new Error(
            "Ficha FPF incompleta: acontecimentos existentes seriam eliminados."
          )
        );
      await expect(
        persistParsedFpfMatchDetail(
          2586317,
          detail
        )
      ).rejects.toThrow(
        "Ficha FPF incompleta"
      );

      expect(mockReplaceMatchDetails)
        .toHaveBeenCalledWith(
          322,
          detail,
          {
            onlyIfEmpty: true,
            expectedExternalId: "fpf:2586317",
            expectedStatus: "played"
          }
        );
    }
  );
  it(
    "permite primeira gravacao de ficha sem acontecimentos",
    async () => {
      const detail: FpfMatchDetail = {
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Visitante",
        homeFpfClubId: 1,
        awayFpfClubId: 2,
        homeScore: 0,
        awayScore: 0,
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

      mockFindMatchIdByFpfMatchId
        .mockResolvedValue(322);

      mockReplaceMatchDetails
        .mockResolvedValue({
          matchId: 322,
          playersSaved: 1,
          eventsSaved: 0
        });

      const result =
        await persistParsedFpfMatchDetail(
          2586317,
          detail
        );

      expect(mockReplaceMatchDetails)
        .toHaveBeenCalledWith(
          322,
          detail,
          {
            onlyIfEmpty: true,
            expectedExternalId: "fpf:2586317",
            expectedStatus: "played"
          }
        );

      expect(result).toEqual({
        matchId: 322,
        fpfMatchId: 2586317,
        playersSaved: 1,
        eventsSaved: 0
      });
    }
  );
});
