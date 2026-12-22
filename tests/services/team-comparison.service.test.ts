import { compareTeams } from "../../src/services/team-comparison.service";
import type { MatchResult } from "../../src/repositories/result.repository";

describe("team-comparison.service", () => {
  const createMatch = (
    overrides: Partial<MatchResult>
  ): MatchResult => ({
    id: 1,
    competitionId: 6,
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

  test("compara corretamente duas equipas", () => {
    const matches: MatchResult[] = [
      createMatch({
        id: 1,
        homeScore: 2,
        awayScore: 1
      }),
      createMatch({
        id: 2,
        homeTeam: "Equipa B",
        awayTeam: "Equipa C",
        homeScore: 3,
        awayScore: 0
      }),
      createMatch({
        id: 3,
        homeTeam: "Equipa A",
        awayTeam: "Equipa C",
        homeScore: 1,
        awayScore: 1
      })
    ];

    const result = compareTeams(
      matches,
      6,
      "Equipa A",
      "Equipa B"
    );

    expect(result.teamA.general).toMatchObject({
      played: 2,
      wins: 1,
      draws: 1,
      points: 4
    });

    expect(result.teamB.general).toMatchObject({
      played: 2,
      wins: 1,
      losses: 1,
      points: 3
    });
  });

  test("nao mistura jogos de outras competicoes", () => {
    const matches: MatchResult[] = [
      createMatch({
        id: 1,
        competitionId: 6,
        homeScore: 2,
        awayScore: 0
      }),
      createMatch({
        id: 2,
        competitionId: 7,
        homeScore: 5,
        awayScore: 0
      })
    ];

    const result = compareTeams(
      matches,
      6,
      "Equipa A",
      "Equipa B"
    );

    expect(result.teamA.general.played).toBe(1);
    expect(result.teamA.general.goalsFor).toBe(2);
  });

  test("rejeita a mesma equipa duas vezes", () => {
    expect(() =>
      compareTeams([], 6, "Equipa A", "Equipa A")
    ).toThrow("Selecione duas equipas diferentes.");
  });

  test("rejeita identificadores de competicao invalidos", () => {
    expect(() =>
      compareTeams([], 0, "Equipa A", "Equipa B")
    ).toThrow();
  });
});