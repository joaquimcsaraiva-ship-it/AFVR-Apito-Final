import request from "supertest";
import app from "../src/app";

import * as matchDetailRepository
  from "../src/repositories/match-detail.repository";

jest.mock("../src/repositories/match-detail.repository");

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
});