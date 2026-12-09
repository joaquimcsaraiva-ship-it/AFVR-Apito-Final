import {
  runPostSyncAudit
} from "../../src/services/post-sync-audit.service";

import type {
  DuplicateAuditMatch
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

describe("post-sync-audit.service", () => {
  test("devolve passed quando os dados estao saudaveis", () => {
    const result =
      runPostSyncAudit([
        createMatch()
      ]);

    expect(result.status).toBe("passed");
    expect(result.matchesChecked).toBe(1);
    expect(result.duplicates.groups).toBe(0);
    expect(result.duplicates.rows).toBe(0);
    expect(result.integrity.issues).toBe(0);
    expect(result.issues).toEqual([]);
  });

  test("devolve warning para duplicado sem conflito de marcador", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          id: 1,
          external_id: "fpf:1"
        }),
        createMatch({
          id: 2,
          external_id: "fpf:2"
        })
      ]);

    expect(result.status).toBe("warning");
    expect(result.matchesChecked).toBe(2);
    expect(result.duplicates.groups).toBe(1);
    expect(result.duplicates.rows).toBe(2);
    expect(
      result.duplicates.conflictingScores
    ).toBe(0);
  });

  test("devolve failed para duplicado com marcadores diferentes", () => {
    const result =
      runPostSyncAudit([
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

    expect(result.status).toBe("failed");
    expect(result.duplicates.groups).toBe(1);
    expect(
      result.duplicates.conflictingScores
    ).toBe(1);
  });
  test("aceita jogo futuro sem marcador", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          home_score: null,
          away_score: null,
          status: "scheduled"
        })
      ]);

    expect(result.status).toBe("passed");
    expect(result.integrity.issues).toBe(0);
    expect(result.issues).toEqual([]);
  });

  test("falha quando o marcador esta incompleto", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          home_score: 2,
          away_score: null
        })
      ]);

    expect(result.status).toBe("failed");
    expect(result.integrity.issues).toBe(1);

    expect(result.issues[0]).toMatchObject({
      code: "partial_score",
      matchId: 1,
      competitionId: 6
    });
  });

  test("falha quando os golos da equipa da casa sao invalidos", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          home_score: -1,
          away_score: 1
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid_home_score"
        })
      ])
    );
  });

  test("falha quando os golos da equipa visitante sao invalidos", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          home_score: 1,
          away_score: -1
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid_away_score"
        })
      ])
    );
  });
  test("falha quando falta a equipa da casa", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          home_team: "   "
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "missing_home_team",
          matchId: 1,
          competitionId: 6
        })
      ])
    );
  });

  test("falha quando falta a equipa visitante", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          away_team: ""
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "missing_away_team"
        })
      ])
    );
  });

  test("falha quando casa e visitante representam a mesma equipa", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          home_team: "SC MESÃO FRIO",
          away_team: "Sc Mesao-Frio"
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "same_team"
        })
      ])
    );
  });

  test("falha quando a data do jogo e invalida", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          played_at: "data-invalida"
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid_played_at"
        })
      ])
    );
  });
  test("falha quando o identificador da competicao e invalido", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          competition_id: 0
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid_competition_id",
          matchId: 1,
          competitionId: 0
        })
      ])
    );
  });
  test("reporta varias anomalias do mesmo jogo", () => {
    const result =
      runPostSyncAudit([
        createMatch({
          competition_id: 0,
          home_team: "",
          away_team: "",
          played_at: "data-invalida",
          home_score: -1,
          away_score: null
        })
      ]);

    expect(result.status).toBe("failed");

    expect(result.issues.map(
      issue => issue.code
    )).toEqual(
      expect.arrayContaining([
        "invalid_competition_id",
        "missing_home_team",
        "missing_away_team",
        "invalid_played_at",
        "partial_score",
        "invalid_home_score"
      ])
    );

    expect(result.integrity.issues).toBe(6);
    expect(result.matchesChecked).toBe(1);
  });
});