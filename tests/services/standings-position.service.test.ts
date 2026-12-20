import {
  assignPositionsByGroup,
  type StandingPositionInput
} from "../../src/services/standings-position.service";

describe("standings-position", () => {
  test("reinicia a numeracao em cada serie", () => {
           const rows: StandingPositionInput[] = [
      { groupName: "Série A", teamName: "Equipa A1", points: 6 },
      { groupName: "Série B", teamName: "Equipa B1", points: 9 },
      { groupName: "Série A", teamName: "Equipa A2", points: 3 },
      { groupName: "Série B", teamName: "Equipa B2", points: 4 }
    ];

    const result = assignPositionsByGroup(rows);

    expect(result.map(row => ({
      team: row.teamName,
      position: row.position
    }))).toEqual([
      { team: "Equipa A1", position: 1 },
      { team: "Equipa B1", position: 1 },
      { team: "Equipa A2", position: 2 },
      { team: "Equipa B2", position: 2 }
    ]);
  });
  test("reinicia a numeracao em cada fase da mesma serie", () => {
    const rows: StandingPositionInput[] = [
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

    const result = assignPositionsByGroup(rows);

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