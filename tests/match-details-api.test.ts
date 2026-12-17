import request from "supertest";
import app from "../src/app";

import * as matchDetailRepository
  from "../src/repositories/match-detail.repository";
import * as resultRepository
  from "../src/repositories/result.repository";

jest.mock("../src/repositories/match-detail.repository");
jest.mock("../src/repositories/result.repository");

describe("Match Details API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("devolve a ficha publica de um jogo", async () => {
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

    const response = await request(app)
      .get("/api/results/322/details");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(details);

    expect(matchDetailRepository.getMatchDetails)
      .toHaveBeenCalledWith(322);
  });

  it("rejeita um identificador invalido", async () => {
    const response = await request(app)
      .get("/api/results/abc/details");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: "Indique um jogo válido."
    });

    expect(matchDetailRepository.getMatchDetails)
      .not.toHaveBeenCalled();
  });
  it("devolve os dados gerais de um jogo", async () => {
    const match = {
      id: 322,
      competitionId: 6,
      homeTeam: "Sc Mesão Frio",
      awayTeam: "Juv. Pedras Salgadas Adrc",
      homeScore: 2,
      awayScore: 1,
      playedAt: "2026-09-06T00:00:00.000Z",
      venue: "Estadio Municipal De Mesao Frio",
      status: "played"
    };

    (resultRepository.getMatchById as jest.Mock)
      .mockResolvedValue(match);

    const response = await request(app)
      .get("/api/results/322");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(match);

    expect(resultRepository.getMatchById)
      .toHaveBeenCalledWith(322);
  });
  it(
    "rejeita um identificador invalido na consulta do jogo",
    async () => {
      const response = await request(app)
        .get("/api/results/abc");

      expect(response.status).toBe(400);

      expect(response.body).toEqual({
        message: "Indique um jogo válido."
      });

      expect(resultRepository.getMatchById)
        .not.toHaveBeenCalled();
    }
  );
  it(
    "devolve 404 quando o jogo nao existe",
    async () => {
      (resultRepository.getMatchById as jest.Mock)
        .mockResolvedValue(null);

      const response = await request(app)
        .get("/api/results/9999999");

      expect(response.status).toBe(404);

      expect(response.body).toEqual({
        message: "Jogo não encontrado."
      });

      expect(resultRepository.getMatchById)
        .toHaveBeenCalledWith(9999999);
    }
  );
});