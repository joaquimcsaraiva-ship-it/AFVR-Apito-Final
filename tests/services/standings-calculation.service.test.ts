import {
  calculateStandings,
  type StandingMatch
} from "../../src/services/standings-calculation.service";

function createMatch(
  overrides: Partial<StandingMatch> = {}
): StandingMatch {
  return {
    competitionId: 6,
    groupName: null,
    homeTeam: "Equipa A",
    awayTeam: "Equipa B",
    homeScore: 3,
    awayScore: 1,
    ...overrides
  };
}

describe("standings-calculation.service", () => {
  test("calcula corretamente uma vitoria", () => {
    const result =
      calculateStandings([
        createMatch()
      ]);

    expect(result.skippedMatches).toEqual([]);
    expect(result.standings).toHaveLength(2);

    const home =
      result.standings.find(
        team => team.teamName === "Equipa A"
      );

    const away =
      result.standings.find(
        team => team.teamName === "Equipa B"
      );

    expect(home).toMatchObject({
      competitionId: 6,
      groupName: "",
      played: 1,
      wins: 1,
      draws: 0,
      losses: 0,
      goalsFor: 3,
      goalsAgainst: 1,
      goalDifference: 2,
      points: 3
    });

    expect(away).toMatchObject({
      competitionId: 6,
      groupName: "",
      played: 1,
      wins: 0,
      draws: 0,
      losses: 1,
      goalsFor: 1,
      goalsAgainst: 3,
      goalDifference: -2,
      points: 0
    });
  });

  test("acumula corretamente vitoria e empate", () => {
    const result =
      calculateStandings([
        createMatch(),
        createMatch({
          awayTeam: "Equipa C",
          homeScore: 2,
          awayScore: 2
        })
      ]);

    const home =
      result.standings.find(
        team => team.teamName === "Equipa A"
      );

    expect(home).toMatchObject({
      played: 2,
      wins: 1,
      draws: 1,
      losses: 0,
      goalsFor: 5,
      goalsAgainst: 3,
      goalDifference: 2,
      points: 4
    });

    expect(home?.played).toBe(
      Number(home?.wins) +
      Number(home?.draws) +
      Number(home?.losses)
    );

    expect(home?.goalDifference).toBe(
      Number(home?.goalsFor) -
      Number(home?.goalsAgainst)
    );

    expect(home?.points).toBe(
      Number(home?.wins) * 3 +
      Number(home?.draws)
    );
  });

  test("ignora jogo sem grupo quando a competicao possui grupos", () => {
    const result =
      calculateStandings([
        createMatch({
          competitionId: 10,
          groupName: "Zona Norte",
          homeTeam: "Equipa Norte A",
          awayTeam: "Equipa Norte B"
        }),
        createMatch({
          competitionId: 10,
          groupName: null,
          homeTeam: "Equipa Sem Serie A",
          awayTeam: "Equipa Sem Serie B"
        })
      ]);

    expect(result.standings).toHaveLength(2);

    expect(
      result.standings.some(
        team =>
          team.teamName ===
          "Equipa Sem Serie A"
      )
    ).toBe(false);

    expect(result.skippedMatches).toEqual([
      {
        competitionId: 10,
        homeTeam: "Equipa Sem Serie A",
        awayTeam: "Equipa Sem Serie B",
        reason: "missing_group"
      }
    ]);
  });
  test("separa os resultados da primeira e segunda fase", () => {
    const result = calculateStandings([
      {
        competitionId: 13,
        groupName: null,
        phaseName: "1.ª Fase",
        homeTeam: "Equipa A",
        awayTeam: "Equipa B",
        homeScore: 3,
        awayScore: 1
      },
      {
        competitionId: 13,
        groupName: null,
        phaseName: "2.ª Fase",
        homeTeam: "Equipa A",
        awayTeam: "Equipa B",
        homeScore: 0,
        awayScore: 2
      }
    ]);

    expect(result.standings).toHaveLength(4);

    const firstPhase = result.standings.find(
      team =>
        team.teamName === "Equipa A" &&
        team.phaseName === "1.ª Fase"
    );

    const secondPhase = result.standings.find(
      team =>
        team.teamName === "Equipa A" &&
        team.phaseName === "2.ª Fase"
    );

    expect(firstPhase).toMatchObject({
      played: 1,
      wins: 1,
      points: 3
    });

    expect(secondPhase).toMatchObject({
      played: 1,
      losses: 1,
      points: 0
    });
  });
});
