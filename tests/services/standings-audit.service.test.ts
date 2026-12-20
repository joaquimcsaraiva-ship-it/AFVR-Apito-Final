import {
  buildStandingsAudit,
  compareStandings,
  type StoredStanding
} from "../../src/services/standings-audit.service";

import type {
  CalculatedStanding
} from "../../src/services/standings-calculation.service";

function createCalculated(
  overrides: Partial<CalculatedStanding> = {}
): CalculatedStanding {
  return {
    competitionId: 6,
    groupName: "",
    teamName: "Equipa A",
    played: 2,
    wins: 1,
    draws: 1,
    losses: 0,
    goalsFor: 5,
    goalsAgainst: 3,
    goalDifference: 2,
    points: 4,
    ...overrides
  };
}

function createStored(
  overrides: Partial<StoredStanding> = {}
): StoredStanding {
  return {
    competitionId: 6,
    groupName: null,
    teamName: "Equipa A",
    played: 2,
    wins: 1,
    draws: 1,
    losses: 0,
    goalsFor: 5,
    goalsAgainst: 3,
    goalDifference: 2,
    points: 4,
    ...overrides
  };
}

describe("standings-audit.service", () => {
  test("nao encontra divergencia quando calculada e gravada sao iguais", () => {
    const result =
      compareStandings(
        [createCalculated()],
        [createStored()]
      );

    expect(result.divergentRows).toBe(0);
  });

  test("encontra divergencia quando os valores sao diferentes", () => {
    const result =
      compareStandings(
        [createCalculated()],
        [
          createStored({
            points: 3
          })
        ]
      );

    expect(result.divergentRows).toBe(1);
  });

  test("encontra divergencia quando falta uma linha num dos lados", () => {
    const calculatedOnly =
      compareStandings(
        [createCalculated()],
        []
      );

    expect(
      calculatedOnly.divergentRows
    ).toBe(1);

    const storedOnly =
      compareStandings(
        [],
        [createStored()]
      );

    expect(
      storedOnly.divergentRows
    ).toBe(1);
  });
  test("devolve SEM RESULTADOS quando a competicao nao tem jogos nem classificacao gravada", () => {
    const result =
      buildStandingsAudit(
        [
          {
            id: 6,
            name: "Competicao sem jogos"
          }
        ],
        [],
        []
      );

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe("SEM RESULTADOS");
  });

  test("devolve OK quando a classificacao calculada e gravada sao iguais", () => {
    const result =
      buildStandingsAudit(
        [
          {
            id: 6,
            name: "Competicao OK"
          }
        ],
        [
          {
            competitionId: 6,
            groupName: null,
            homeTeam: "Equipa A",
            awayTeam: "Equipa B",
            homeScore: 1,
            awayScore: 1
          }
        ],
        [
          createStored({
            teamName: "Equipa A",
            played: 1,
            wins: 0,
            draws: 1,
            losses: 0,
            goalsFor: 1,
            goalsAgainst: 1,
            goalDifference: 0,
            points: 1
          }),
          createStored({
            teamName: "Equipa B",
            played: 1,
            wins: 0,
            draws: 1,
            losses: 0,
            goalsFor: 1,
            goalsAgainst: 1,
            goalDifference: 0,
            points: 1
          })
        ]
      );

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe("OK");
    expect(result[0].divergent_rows).toBe(0);
  });
  test("devolve DIVERGENCIAS quando a classificacao calculada e gravada sao diferentes", () => {
    const result =
      buildStandingsAudit(
        [
          {
            id: 6,
            name: "Competicao com divergencias"
          }
        ],
        [
          {
            competitionId: 6,
            groupName: null,
            homeTeam: "Equipa A",
            awayTeam: "Equipa B",
            homeScore: 1,
            awayScore: 1
          }
        ],
        [
          createStored({
            teamName: "Equipa A",
            played: 1,
            wins: 0,
            draws: 1,
            losses: 0,
            goalsFor: 1,
            goalsAgainst: 1,
            goalDifference: 0,
            points: 2
          }),
          createStored({
                        teamName: "Equipa B",
            played: 1,
            wins: 0,
            draws: 1,
            losses: 0,
            goalsFor: 1,
            goalsAgainst: 1,
            goalDifference: 0,
            points: 1
          })
        ]
      );

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe("DIVERGENCIAS");
    expect(result[0].divergent_rows).toBe(1);
  });
  test("deteta classificacoes de fases diferentes sem perder registos", () => {
    const calculated = [
      createCalculated({
        competitionId: 13,
        phaseName: "1.ª Fase",
        points: 6
      }),
      createCalculated({
        competitionId: 13,
        phaseName: "2.ª Fase",
        points: 3
      })
    ];

    const stored = [
      createStored({
        competitionId: 13,
        phaseName: "1.ª Fase",
        points: 5
      }),
      createStored({
        competitionId: 13,
        phaseName: "2.ª Fase",
        points: 3,
        pointsNumerator: 5,
        pointsDenominator: 1
      })
    ];

    const result =
      compareStandings(calculated, stored);

    expect(result.divergentRows).toBe(1);
  });
  test("deteta pontos fracionarios incorretos na segunda fase", () => {
    const calculated = [
      createCalculated({
        competitionId: 13,
        phaseName: "1.ª Fase",
        points: 6
      }),
      createCalculated({
        competitionId: 13,
        phaseName: "2.ª Fase",
        points: 3
      })
    ];

    const stored = [
      createStored({
        competitionId: 13,
        phaseName: "1.ª Fase",
        points: 6
      }),
      createStored({
        competitionId: 13,
        phaseName: "2.ª Fase",
        points: 3,
        pointsNumerator: 4,
        pointsDenominator: 1
      })
    ];

    const result =
      compareStandings(calculated, stored);

    expect(result.divergentRows).toBe(1);
  });
});
