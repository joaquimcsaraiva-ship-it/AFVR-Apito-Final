import type { Request, Response } from "express";

import {
  getTeamStatistics,
  getPlayerRankings
} from "../../src/controllers/statistics.controller";

import {
  listByCompetition
} from "../../src/repositories/result.repository";

jest.mock("../../src/repositories/result.repository", () => ({
  listByCompetition: jest.fn()
}));

jest.mock("../../src/repositories/match-detail.repository", () => ({
  getMatchDetails: jest.fn(),
  listMatchIdsWithDetailsByCompetition: jest.fn()
}));

const mockedListByCompetition =
  listByCompetition as jest.MockedFunction<
    typeof listByCompetition
  >;

describe("statistics.controller", () => {
  const createResponse = () => {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };

    return res;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("devolve estatisticas de uma equipa valida", async () => {
     mockedListByCompetition.mockResolvedValue([
      {
        id: 1,
        competitionId: 10,
        homeTeam: "Equipa A",
        awayTeam: "Equipa B",
        phaseName: null,
        groupName: null,
        playedAt: new Date("2026-12-01T15:00:00Z"),
        venue: null,
        homeScore: 2,
        awayScore: 1,
        status: "played",
        source: "fpf",
        updatedAt: new Date("2026-12-01T18:00:00Z")
      }
    ]);

    const req = {
      query: {
        competitionId: "10",
        teamName: "Equipa A"
      }
    } as unknown as Request;

    const res = createResponse();

    await getTeamStatistics(
      req,
      res as unknown as Response
    );

    expect(mockedListByCompetition)
      .toHaveBeenCalledWith(10);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        competitionId: 10,
        teamName: "Equipa A",
        general: expect.objectContaining({
          played: 1,
          wins: 1,
          points: 3
        })
      })
    );
  });

  test("rejeita parametros invalidos", async () => {
    const req = {
      query: {
        competitionId: "abc",
        teamName: ""
      }
    } as unknown as Request;

    const res = createResponse();

    await getTeamStatistics(
      req,
      res as unknown as Response
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockedListByCompetition)
      .not.toHaveBeenCalled();
  });

  test("trata erros da consulta", async () => {
    mockedListByCompetition.mockRejectedValue(
      new Error("Erro simulado")
    );

    const req = {
      query: {
        competitionId: "10",
        teamName: "Equipa A"
      }
    } as unknown as Request;

    const res = createResponse();

    const consoleSpy =
      jest.spyOn(console, "error")
        .mockImplementation(() => {});

    try {
      await getTeamStatistics(
        req,
        res as unknown as Response
      );

      expect(res.status).toHaveBeenCalledWith(500);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  test("devolve rankings e cobertura estatistica", async () => {
    mockedListByCompetition.mockResolvedValue([
      {
        id: 322,
        competitionId: 6,
        homeTeam: "Equipa A",
        awayTeam: "Equipa B",
        phaseName: null,
        groupName: null,
        playedAt: new Date("2026-12-01T15:00:00Z"),
        venue: null,
        homeScore: 2,
        awayScore: 1,
        status: "played",
        source: "fpf",
        updatedAt: new Date("2026-12-01T18:00:00Z")
      }
    ]);

    const detailRepository = jest.requireMock(
      "../../src/repositories/match-detail.repository"
    );

    detailRepository.listMatchIdsWithDetailsByCompetition
      .mockResolvedValue([322]);

    detailRepository.getMatchDetails.mockResolvedValue({
      matchId: 322,
      players: [
        {
          fpfPlayerId: 101,
          team: "home",
          role: "starter",
          shirtNumber: 9,
          name: "Jogador A"
        }
      ],
      events: [
        {
          type: "goal",
          period: "first_half",
          minute: 20,
          addedTime: null,
          minuteLabel: "20",
          playerName: "Jogador A",
          playerInName: null,
          playerOutName: null,
          homeScore: 1,
          awayScore: 0,
          rawEventType: null
        }
      ]
    });

    const req = {
      query: { competitionId: "6" }
    } as unknown as Request;

    const res = createResponse();

    await getPlayerRankings(
      req,
      res as unknown as Response
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        competitionId: 6,
        experimental: true,
        coverage: {
          playedMatches: 1,
          matchesAnalyzed: 1,
          percentage: 100
        },
        rankings: expect.arrayContaining([
          expect.objectContaining({
            playerId: 101,
            goals: 1
          })
        ])
      })
    );
  });

  test("rejeita competicao invalida nos rankings", async () => {
    const req = {
      query: { competitionId: "abc" }
    } as unknown as Request;

    const res = createResponse();

    await getPlayerRankings(
      req,
      res as unknown as Response
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockedListByCompetition)
      .not.toHaveBeenCalled();
  });

  test("devolve rankings vazios sem fichas detalhadas", async () => {
    mockedListByCompetition.mockResolvedValue([]);

    const detailRepository = jest.requireMock(
      "../../src/repositories/match-detail.repository"
    );

    detailRepository.listMatchIdsWithDetailsByCompetition
      .mockResolvedValue([]);

    const req = {
      query: { competitionId: "6" }
    } as unknown as Request;

    const res = createResponse();

    await getPlayerRankings(
      req,
      res as unknown as Response
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        experimental: true,
        coverage: {
          playedMatches: 0,
          matchesAnalyzed: 0,
          percentage: 0
        },
        rankings: []
      })
    );
  });

  test("trata erros na consulta dos rankings", async () => {
    mockedListByCompetition.mockRejectedValue(
      new Error("Erro simulado")
    );

    const req = {
      query: { competitionId: "6" }
    } as unknown as Request;

    const res = createResponse();

    const consoleSpy = jest.spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      await getPlayerRankings(
        req,
        res as unknown as Response
      );

      expect(res.status).toHaveBeenCalledWith(500);
    } finally {
      consoleSpy.mockRestore();
    }
  });
});