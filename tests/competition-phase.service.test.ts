import {
  resolveCompetitionPhase
} from "../src/services/competition-phase.service";

describe("competition-phase.service", () => {
  it.each([
    ["Liga de Ouro", "gold"],
    ["liga de prata", "silver"],
    ["LIGA DE BRONZE", "bronze"],
    ["Play-Off", "playoff"],
    ["Playoff", "playoff"]
  ])(
    "resolve designacao explicita %s",
    (groupName, expected) => {
      expect(
        resolveCompetitionPhase(
          10,
          groupName
        ).phaseKey
      ).toBe(expected);
    }
  );

  it.each([
    [10, "Zona Norte"],
    [10, "Zona Centro"],
    [10, "Zona Sul"],
    [14, "Zona Norte"],
    [15, "Zona Sul"],
    [17, "Série A"],
    [17, "Serie B"]
  ])(
    "resolve competicao %i e grupo %s como phase_1",
    (competitionId, groupName) => {
      expect(
        resolveCompetitionPhase(
          competitionId,
          groupName
        )
      ).toMatchObject({
        phaseKey: "phase_1",
        confidence: "mapped"
      });
    }
  );

  it.each([
    [6, null],
    [12, null]
  ])(
    "resolve competicao %i como fase unica",
    (competitionId, groupName) => {
      expect(
        resolveCompetitionPhase(
          competitionId,
          groupName
        )
      ).toMatchObject({
        phaseKey: "single_phase",
        confidence: "mapped"
      });
    }
  );

  it.each([
    [7, null],
    [8, null],
    [9, null],
    [11, null],
    [13, null],
    [16, null]
  ])(
    "mantem competicao %i como unknown sem evidencia",
    (competitionId, groupName) => {
      expect(
        resolveCompetitionPhase(
          competitionId,
          groupName
        )
      ).toMatchObject({
        phaseKey: "unknown",
        confidence: "unknown"
      });
    }
  );

  it("nao transforma uma zona desconhecida em phase_1", () => {
    expect(
      resolveCompetitionPhase(
        7,
        "Zona Norte"
      ).phaseKey
    ).toBe("unknown");
  });
  it("resolve a primeira fase atraves de phaseName", () => {
    expect(
      resolveCompetitionPhase(
        7,
        null,
        "1.ª Fase"
      )
    ).toMatchObject({
      phaseKey: "phase_1",
      confidence: "explicit"
    });
  });
  it("resolve a segunda fase atraves de phaseName", () => {
    expect(
      resolveCompetitionPhase(
        13,
        null,
        "2.ª Fase"
      )
    ).toMatchObject({
      phaseKey: "phase_2",
      confidence: "explicit"
    });
  });
});
