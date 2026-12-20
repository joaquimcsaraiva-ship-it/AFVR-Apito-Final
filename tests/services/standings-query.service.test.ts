const mockGetByCompetitionId = jest.fn();

jest.mock("../../src/repositories/standings.repository", () => ({
  getByCompetitionId: mockGetByCompetitionId
}));

import * as service from "../../src/services/standings-query.service";

describe("standings-query.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("devolve as classificacoes sem alterar os dados", async () => {
    const standings = [
      {
        id: 1,
        competitionId: 6,
        groupName: "Série A",
        teamName: "Equipa A",
        played: 2,
        wins: 2,
        draws: 0,
        losses: 0,
        goalsFor: 5,
        goalsAgainst: 1,
        goalDifference: 4,
        points: 6
      },
      {
        id: 2,
        competitionId: 6,
        groupName: "Série B",
        teamName: "Equipa B",
        played: 2,
        wins: 1,
        draws: 1,
        losses: 0,
        goalsFor: 3,
        goalsAgainst: 1,
        goalDifference: 2,
        points: 4
      }
    ];

    mockGetByCompetitionId.mockResolvedValue(standings);

    const result = await service.getByCompetitionId(6);

    expect(mockGetByCompetitionId).toHaveBeenCalledWith(6);
    expect(result).toEqual(
  expect.arrayContaining([
    expect.objectContaining(standings[0]),
    expect.objectContaining(standings[1])
  ])
);
  });
  test("atribui posicoes independentes por serie", async () => {
    const standings = [
      {
        groupName: "Série A",
        teamName: "Equipa A1",
        points: 9
      },
      {
        groupName: "Série B",
        teamName: "Equipa B1",
        points: 6
      },
      {
        groupName: "Série A",
        teamName: "Equipa A2",
        points: 3
      },
      {
        groupName: "Série B",
        teamName: "Equipa B2",
        points: 1
      }
    ];

    mockGetByCompetitionId.mockResolvedValue(standings);

    const result = await service.getByCompetitionId(6);

    expect(result.map(row => ({
      teamName: row.teamName,
      position: "position" in row ? row.position : undefined
    }))).toEqual([
      { teamName: "Equipa A1", position: 1 },
      { teamName: "Equipa B1", position: 1 },
      { teamName: "Equipa A2", position: 2 },
      { teamName: "Equipa B2", position: 2 }
    ]);
  });
  test("preserva groupName null e atribui posicao", async () => {
    const standings = [
      {
        groupName: null,
        teamName: "Equipa A",
        points: 6
      },
      {
        groupName: null,
        teamName: "Equipa B",
        points: 3
      }
    ];

    mockGetByCompetitionId.mockResolvedValue(standings);

    const result = await service.getByCompetitionId(6);

    expect(result).toEqual([
      {
        groupName: null,
        teamName: "Equipa A",
        points: 6,
        position: 1
      },
      {
        groupName: null,
        teamName: "Equipa B",
        points: 3,
        position: 2
      }
    ]);
  });
  test("atribui posicoes independentes por fase na mesma serie", async () => {
    const standings = [
      {
        groupName: "Série A",
        phaseName: "1.ª Fase",
        teamName: "Equipa A",
        points: 9
      },
      {
        groupName: "Série A",
        phaseName: "2.ª Fase",
        teamName: "Equipa A",
        points: 3
      },
      {
        groupName: "Série A",
        phaseName: "1.ª Fase",
        teamName: "Equipa B",
        points: 6
      },
      {
        groupName: "Série A",
        phaseName: "2.ª Fase",
        teamName: "Equipa B",
        points: 1
      }
    ];

    mockGetByCompetitionId.mockResolvedValue(standings);

    const result = await service.getByCompetitionId(6);

    expect(result.map(row => ({
      phase: row.phaseName,
      team: row.teamName,
      position: row.position
    }))).toEqual([
      { phase: "1.ª Fase", team: "Equipa A", position: 1 },
      { phase: "2.ª Fase", team: "Equipa A", position: 1 },
      { phase: "1.ª Fase", team: "Equipa B", position: 2 },
      { phase: "2.ª Fase", team: "Equipa B", position: 2 }
    ]);
  });
});