import {
  auditMatchDuplicates,
  type DuplicateAuditMatch
} from "../../src/services/match-duplicate-audit.service";

function createMatch(
  overrides: Partial<DuplicateAuditMatch> = {}
): DuplicateAuditMatch {
  return {
    id: 1,
    competition_id: 6,
    external_id: "fpf:1",
    home_team: "Sc Mesão Frio",
    away_team: "Abambres Sc",
    played_at: "2026-12-06T15:00:00.000Z",
    home_score: 2,
    away_score: 1,
    status: "played",
    source: "fpf",
    official_source: "fpf",
    verification_status: "official",
    ...overrides
  };
}

describe("match-duplicate-audit.service", () => {
  test("identifica dois jogos equivalentes como duplicados", () => {
    const result =
      auditMatchDuplicates([
        createMatch(),
        createMatch({
          id: 2,
          external_id: "fpf:2"
        })
      ]);

    expect(result.matches).toBe(2);
    expect(result.duplicateGroups).toBe(1);
    expect(result.duplicateRows).toBe(2);
    expect(result.groupsWithConflictingScores).toBe(0);

    expect(result.duplicates[0]).toMatchObject({
      competitionId: 6,
      day: "2026-12-06",
      homeTeam: "Sc Mesão Frio",
      awayTeam: "Abambres Sc",
      total: 2,
      conflictingScores: false
    });
  });

  test("normaliza acentos maiusculas e pontuacao nos nomes", () => {
    const result =
      auditMatchDuplicates([
        createMatch({
          id: 1,
          home_team: "SC MESÃO FRIO",
          away_team: "Abambres SC"
        }),
        createMatch({
          id: 2,
          home_team: "Sc Mesao-Frio",
          away_team: "Abambres Sc"
        })
      ]);

    expect(result.duplicateGroups).toBe(1);
    expect(result.duplicateRows).toBe(2);
  });

  test("assinala marcadores diferentes no mesmo jogo logico", () => {
    const result =
      auditMatchDuplicates([
        createMatch({
          id: 1,
          home_score: 2,
          away_score: 1
        }),
        createMatch({
          id: 2,
          home_score: 3,
          away_score: 1
        })
      ]);

    expect(result.duplicateGroups).toBe(1);
    expect(result.groupsWithConflictingScores).toBe(1);
    expect(
      result.duplicates[0].conflictingScores
    ).toBe(true);
  });
  test("nao considera contraditorios um resultado e um jogo sem marcador", () => {
    const result = auditMatchDuplicates([
      createMatch({
        id: 444,
        external_id: "fpf:4257471646",
        home_team: "Atei Fc",
        away_team: "Sc Régua",
        played_at: "2026-12-13T15:00:00.000Z",
        home_score: null,
        away_score: null,
        status: "scheduled",
        source: "manual"
      }),
      createMatch({
        id: 110981,
        external_id: "manual:teste",
        home_team: "Atei Fc",
        away_team: "Sc Régua",
        played_at: "2026-12-13T15:00:00.000Z",
        home_score: 2,
        away_score: 3,
        status: "played",
        source: "manual"
      })
    ]);

    expect(result.duplicateGroups).toBe(1);
    expect(result.duplicateRows).toBe(2);
    expect(result.groupsWithConflictingScores).toBe(0);
    expect(result.duplicates[0].conflictingScores).toBe(false);
  });
});