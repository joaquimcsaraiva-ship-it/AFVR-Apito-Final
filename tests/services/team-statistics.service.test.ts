import {
  calculateTeamStatistics,
  calculateHomeAwayStatistics,
  calculateRecentForm
} from "../../src/services/team-statistics.service";

import type {
  MatchResult
} from "../../src/repositories/result.repository";

describe("team-statistics.service", () => {
  const createMatch = (
    overrides: Partial<MatchResult>
  ): MatchResult => ({
    id: 1,
    competitionId: 1,
    homeTeam: "Equipa A",
    awayTeam: "Equipa B",
    phaseName: null,
    groupName: null,
    playedAt: new Date("2026-12-01T15:00:00Z"),
    venue: null,
    homeScore: 0,
    awayScore: 0,
    status: "played",
    source: "fpf",
    updatedAt: new Date("2026-12-01T18:00:00Z"),
    ...overrides
  });

  test("separa corretamente estatisticas em casa e fora", () => {
    const matches: MatchResult[] = [
      createMatch({
        id: 1,
        homeTeam: "Equipa A",
        awayTeam: "Equipa B",
        homeScore: 3,
        awayScore: 1
      }),
      createMatch({
        id: 2,
        homeTeam: "Equipa C",
        awayTeam: "Equipa A",
        homeScore: 2,
        awayScore: 2
      }),
      createMatch({
        id: 3,
        homeTeam: "Equipa A",
        awayTeam: "Equipa D",
        homeScore: 0,
        awayScore: 1
      }),
      createMatch({
        id: 4,
        homeTeam: "Equipa E",
        awayTeam: "Equipa A",
        homeScore: 1,
        awayScore: 2
      }),
      createMatch({
        id: 5,
        homeTeam: "Equipa A",
        awayTeam: "Equipa F",
        status: "scheduled",
        homeScore: null,
        awayScore: null
      })
    ];

    const result =
      calculateHomeAwayStatistics(matches, "Equipa A");

    expect(result.home).toMatchObject({
      played: 2,
      wins: 1,
      draws: 0,
      losses: 1,
      goalsFor: 3,
      goalsAgainst: 2,
      points: 3
    });

    expect(result.away).toMatchObject({
      played: 2,
      wins: 1,
      draws: 1,
      losses: 0,
      goalsFor: 4,
      goalsAgainst: 3,
      points: 4
    });
    });

  test("calcula vitorias empates derrotas e pontos", () => {
    const matches: MatchResult[] = [
      createMatch({
        id: 1,
        homeScore: 2,
        awayScore: 1
      }),
      createMatch({
        id: 2,
        homeTeam: "Equipa C",
        awayTeam: "Equipa A",
        homeScore: 1,
        awayScore: 1
      }),
      createMatch({
        id: 3,
        homeScore: 0,
        awayScore: 3
      })
    ];

    const result =
      calculateTeamStatistics(matches, "Equipa A");

    expect(result).toMatchObject({
      played: 3,
      wins: 1,
      draws: 1,
      losses: 1,
      goalsFor: 3,
      goalsAgainst: 5,
      goalDifference: -2,
      points: 4
    });

    expect(result.averageGoalsFor).toBe(1);
    expect(result.averageGoalsAgainst).toBeCloseTo(5 / 3);
  });

  test("ignora jogos sem resultado e jogos agendados", () => {
    const matches: MatchResult[] = [
      createMatch({
        id: 1,
        homeScore: null,
        awayScore: null
      }),
      createMatch({
        id: 2,
        status: "scheduled",
        homeScore: 0,
        awayScore: 0
      }),
      createMatch({
        id: 3,
        homeScore: 3,
        awayScore: 0
      })
    ];

    const result =
      calculateTeamStatistics(matches, "Equipa A");

    expect(result.played).toBe(1);
    expect(result.wins).toBe(1);
    expect(result.points).toBe(3);
  });

  test("ignora jogos de outras equipas", () => {
    const matches: MatchResult[] = [
      createMatch({
        homeTeam: "Equipa C",
        awayTeam: "Equipa D",
        homeScore: 5,
        awayScore: 0
      })
    ];

    const result =
      calculateTeamStatistics(matches, "Equipa A");

    expect(result.played).toBe(0);
    expect(result.points).toBe(0);
    expect(result.averageGoalsFor).toBe(0);
    expect(result.averageGoalsAgainst).toBe(0);
  });
  test("calcula a forma recente dos ultimos cinco jogos", () => {
    const matches: MatchResult[] = [
      createMatch({
        id: 1,
        playedAt: new Date("2026-12-01T15:00:00Z"),
        homeScore: 2,
        awayScore: 0
      }),
      createMatch({
        id: 2,
        playedAt: new Date("2026-12-05T15:00:00Z"),
        homeScore: 1,
        awayScore: 1
      }),
      createMatch({
        id: 3,
        playedAt: new Date("2026-12-08T15:00:00Z"),
        homeScore: 0,
        awayScore: 2
      }),
      createMatch({
        id: 4,
        playedAt: new Date("2026-12-12T15:00:00Z"),
        homeScore: 3,
        awayScore: 1
      }),
      createMatch({
        id: 5,
        playedAt: new Date("2026-12-15T15:00:00Z"),
        homeScore: 1,
        awayScore: 0
      }),
      createMatch({
        id: 6,
        playedAt: new Date("2026-12-18T15:00:00Z"),
        homeScore: 0,
        awayScore: 0
      }),
      createMatch({
        id: 7,
        playedAt: new Date("2026-12-20T15:00:00Z"),
        status: "scheduled",
        homeScore: null,
        awayScore: null
      })
    ];

    const result =
      calculateRecentForm(matches, "Equipa A");

    expect(result.results).toEqual([
      "E", "V", "V", "D", "E"
    ]);

    expect(result.statistics.played).toBe(5);
    expect(result.statistics.wins).toBe(2);
    expect(result.statistics.draws).toBe(2);
    expect(result.statistics.losses).toBe(1);
    expect(result.statistics.points).toBe(8);
  });

});