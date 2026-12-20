const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import * as repository from "../../src/repositories/standings.repository";

describe("standings.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("devolve classificacoes da competicao correta", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          competition_id: 6,
          group_name: "Série A",
          team_name: "SC Mesão Frio",
          played: 2,
          wins: 1,
          draws: 1,
          losses: 0,
          goals_for: 3,
          goals_against: 2,
          goal_difference: 1,
          points: 4
        }
      ]
    });

    const result = await repository.getByCompetitionId(6);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "points_numerator::numeric / NULLIF(points_denominator, 0)"
      ),
      [6]
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      competitionId: 6,
      groupName: "Série A",
      teamName: "SC Mesão Frio",
      played: 2,
      points: 4
    });
  });
  it("consulta classificacoes ordenadas pelos criterios atuais", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    await repository.getByCompetitionId(6);

        expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "points_numerator::numeric / NULLIF(points_denominator, 0)"
      ),
      [6]
    );

    const sql = mockQuery.mock.calls[0][0];

    expect(sql).toContain("goal_difference DESC");
    expect(sql).toContain("goals_for DESC");
    expect(sql).toContain("team_name ASC");
  });
    it("preserva equipas de series diferentes", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          competition_id: 6,
          group_name: "Série A",
          team_name: "Equipa A",
          played: 2,
          wins: 2,
          draws: 0,
          losses: 0,
          goals_for: 5,
          goals_against: 1,
          goal_difference: 4,
          points: 6
        },
        {
          id: 2,
          competition_id: 6,
          group_name: "Série B",
          team_name: "Equipa B",
          played: 2,
          wins: 1,
          draws: 1,
          losses: 0,
          goals_for: 3,
          goals_against: 1,
          goal_difference: 2,
          points: 4
        }
      ]
    });

    const result = await repository.getByCompetitionId(6);

    expect(result).toHaveLength(2);

    expect(result[0]).toMatchObject({
      teamName: "Equipa A",
      groupName: "Série A",
      points: 6
    });

    expect(result[1]).toMatchObject({
      teamName: "Equipa B",
      groupName: "Série B",
      points: 4
    });
  });
  it("preserva a identificacao da fase", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          competition_id: 13,
          group_name: null,
          phase_name: "2.ª Fase",
          team_name: "Equipa A",
          played: 1,
          wins: 1,
          draws: 0,
          losses: 0,
          goals_for: 2,
          goals_against: 0,
          goal_difference: 2,
          points: 3
        }
      ]
    });

    const result =
      await repository.getByCompetitionId(13);

    expect(result).toHaveLength(1);

    expect(result[0]).toMatchObject({
      competitionId: 13,
      groupName: null,
      phaseName: "2.ª Fase",
      teamName: "Equipa A",
      points: 3
    });
  });
  it("converte e preserva pontos fracionarios", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          competition_id: 13,
          group_name: null,
          phase_name: "2.ª Fase",
          team_name: "CDC Montalegre",
          played: 2,
          wins: 2,
          draws: 0,
          losses: 0,
          goals_for: 5,
          goals_against: 1,
          goal_difference: 4,
          points: 6,
          points_numerator: "25",
          points_denominator: "3"
        }
      ]
    });

    const result =
      await repository.getByCompetitionId(13);

    expect(result).toHaveLength(1);

    expect(result[0]).toMatchObject({
      competitionId: 13,
      phaseName: "2.ª Fase",
      teamName: "CDC Montalegre",
      points: 6,
      pointsNumerator: 25,
      pointsDenominator: 3
    });
  });

});