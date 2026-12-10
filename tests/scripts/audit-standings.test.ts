const mockGetStandingsAuditData =
  jest.fn();

jest.mock(
  "../../src/repositories/standings-audit.repository",
  () => ({
    getStandingsAuditData:
      mockGetStandingsAuditData
  })
);

import {
  auditStandings
} from "../../src/scripts/audit-standings";

describe("audit-standings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("devolve classificacoes sem divergencias", async () => {
    mockGetStandingsAuditData.mockResolvedValue({
      competitions: [
        {
          id: 6,
          name: "Competicao A"
        }
      ],
      matches: [
        {
          competitionId: 6,
          groupName: null,
          homeTeam: "Equipa A",
          awayTeam: "Equipa B",
          homeScore: 1,
          awayScore: 1
        }
      ],
      storedStandings: [
        {
          competitionId: 6,
          groupName: null,
          teamName: "Equipa A",
          played: 1,
          wins: 0,
          draws: 1,
          losses: 0,
          goalsFor: 1,
          goalsAgainst: 1,
          goalDifference: 0,
          points: 1
        },
        {
          competitionId: 6,
          groupName: null,
          teamName: "Equipa B",
          played: 1,
          wins: 0,
          draws: 1,
          losses: 0,
          goalsFor: 1,
          goalsAgainst: 1,
          goalDifference: 0,
          points: 1
        }
      ]
    });

    const result =
      await auditStandings();

    expect(result.rows).toHaveLength(1);

    expect(
      result.divergentCompetitions
    ).toEqual([]);

    expect(result.rows[0]).toMatchObject({
      competition_id: 6,
      played_matches: 1,
      calculated_rows: 2,
      stored_rows: 2,
      divergent_rows: 0,
      status: "OK"
    });
  });

  test("inclui competicao com divergencias no resultado", async () => {
    mockGetStandingsAuditData.mockResolvedValue({
      competitions: [
        {
          id: 6,
          name: "Competicao A"
        }
      ],
      matches: [
        {
          competitionId: 6,
          groupName: null,
          homeTeam: "Equipa A",
          awayTeam: "Equipa B",
          homeScore: 1,
          awayScore: 1
        }
      ],
      storedStandings: [
        {
          competitionId: 6,
          groupName: null,
          teamName: "Equipa A",
          played: 1,
          wins: 0,
          draws: 1,
          losses: 0,
          goalsFor: 1,
          goalsAgainst: 1,
          goalDifference: 0,
          points: 2
        },
        {
          competitionId: 6,
          groupName: null,
          teamName: "Equipa B",
          played: 1,
          wins: 0,
          draws: 1,
          losses: 0,
          goalsFor: 1,
          goalsAgainst: 1,
          goalDifference: 0,
          points: 1
        }
      ]
    });

    const result =
      await auditStandings();

    expect(result.rows).toHaveLength(1);

    expect(
      result.divergentCompetitions
    ).toHaveLength(1);

    expect(
      result.divergentCompetitions[0]
    ).toMatchObject({
      competition_id: 6,
      divergent_rows: 1,
      status: "DIVERGENCIAS"
    });
  });

  test("nao considera sem resultados como divergencia", async () => {
    mockGetStandingsAuditData.mockResolvedValue({
      competitions: [
        {
          id: 12,
          name: "Competicao Sem Resultados"
        }
      ],
      matches: [],
      storedStandings: []
    });

    const result =
      await auditStandings();

    expect(result.rows).toHaveLength(1);

    expect(result.rows[0].status)
      .toBe("SEM RESULTADOS");

    expect(
      result.divergentCompetitions
    ).toEqual([]);
  });
});