import * as controller from "../../src/controllers/result.controller";
import * as repository from "../../src/repositories/result.repository";

jest.mock("../../src/repositories/result.repository");
import * as matchDetailRepository
  from "../../src/repositories/match-detail.repository";

jest.mock("../../src/repositories/match-detail.repository");

const createResponse = () => {
  const res: any = {};

  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);

  return res;
};

describe("result.controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getByCompetition", () => {
    it("deve devolver 400 para competição inválida", async () => {
      const res = createResponse();

      await controller.getByCompetition(
        { query: {} } as any,
        res
      );

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("deve devolver resultados", async () => {
      const res = createResponse();

      (repository.listByCompetition as jest.Mock)
        .mockResolvedValue([{ id: 1 }]);

      await controller.getByCompetition(
        { query: { competitionId: "1" } } as any,
        res
      );

      expect(res.json).toHaveBeenCalledWith([{ id: 1 }]);
    });
  });

  describe("getStandings", () => {
    it("deve devolver 400 para competição inválida", async () => {
      const res = createResponse();

      await controller.getStandings(
        { query: {} } as any,
        res
      );

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("deve devolver classificações", async () => {
      const res = createResponse();

      (repository.standingsByCompetition as jest.Mock)
        .mockResolvedValue([{ team: "A" }]);

      await controller.getStandings(
        { query: { competitionId: "1" } } as any,
        res
      );

      expect(res.json).toHaveBeenCalledWith({
        standings: [{ team: "A" }],
        hasPlayedMatches: true
      });
    });
  });
  describe("getPublicMatchDetails", () => {
    it("devolve jogadores e eventos de um jogo valido", async () => {
      const res = createResponse();

      const details = {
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
      };

      (matchDetailRepository.getMatchDetails as jest.Mock)
        .mockResolvedValue(details);

      await controller.getPublicMatchDetails(
        { params: { matchId: "322" } } as any,
        res
      );

      expect(matchDetailRepository.getMatchDetails)
        .toHaveBeenCalledWith(322);

      expect(res.json)
        .toHaveBeenCalledWith(details);
    });
    it("devolve 400 quando o identificador do jogo e invalido", async () => {
      const res = createResponse();

      await controller.getPublicMatchDetails(
        { params: { matchId: "abc" } } as any,
        res
      );

      expect(res.status)
        .toHaveBeenCalledWith(400);

      expect(res.json)
        .toHaveBeenCalledWith({
          message: "Indique um jogo válido."
        });

      expect(matchDetailRepository.getMatchDetails)
        .not.toHaveBeenCalled();
    });
  });
});