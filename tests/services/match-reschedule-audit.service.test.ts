import {
  auditMatchReschedules
} from "../../src/services/match-reschedule-audit.service";

describe("Auditoria de reagendamentos FPF", () => {
  test("identifica possivel reagendamento com data diferente", () => {
    const matches = [
      {
        id: 259,
        competition_id: 5,
        external_id: "fpf:4285858506",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf"
      },
      {
        id: 76401,
        competition_id: 5,
        external_id: "fpf:1974149999",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(1);

expect(result.candidates[0]).toMatchObject({
  competitionId: 5,
  matchIds: [259, 76401],
  dates: [
    "2026-11-22T10:00:00.000Z",
    "2026-11-21T10:00:00.000Z"
  ],
  sameTime: true,
  status: "pending_review",
  priority: "high"
});
  });
  test("ignora jogos separados por varias semanas", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "fpf:100",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-01T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf"
      },
      {
        id: 200,
        competition_id: 5,
        external_id: "fpf:200",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2027-01-10T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(0);
  });
  test("ignora jogos de series diferentes", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "fpf:100",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série A"
      },
      {
        id: 200,
        competition_id: 5,
        external_id: "fpf:200",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(0);
  });
  test("ignora jogos de fases diferentes", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "fpf:100",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      },
      {
        id: 200,
        competition_id: 5,
        external_id: "fpf:200",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "2.ª Fase",
        group_name: "Série B"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(0);
  });
  test("identifica reagendamento com data e hora diferentes", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "fpf:100",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      },
      {
        id: 200,
        competition_id: 5,
        external_id: "fpf:200",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T11:30:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(1);

    expect(result.candidates[0]).toMatchObject({
      competitionId: 5,
      matchIds: [100, 200],
      dates: [
        "2026-11-21T10:00:00.000Z",
        "2026-11-22T11:30:00.000Z"
      ],
      sameTime: false,
      status: "pending_review",
      priority: "normal"
    });
  });
  test("sinaliza jogos proximos sem confirmar duplicacao", () => {
    const matches = [
      {
        id: 300,
        competition_id: 5,
        external_id: "fpf:300",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      },
      {
        id: 301,
        competition_id: 5,
        external_id: "fpf:301",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(1);

    expect(result.candidates[0]).toMatchObject({
      competitionId: 5,
      matchIds: [300, 301],
      sameTime: true
    });
  });
  test("ignora jogos com resultados registados", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "fpf:100",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "played",
        home_score: 3,
        away_score: 1,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      },
      {
        id: 200,
        competition_id: 5,
        external_id: "fpf:200",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(0);
  });
  test("ignora jogos de origem manual", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "manual:100",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "manual",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      },
      {
        id: 200,
        competition_id: 5,
        external_id: "fpf:200",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(0);
  });
  test("ignora jogos de competicoes diferentes", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "fpf:100",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      },
      {
        id: 200,
        competition_id: 6,
        external_id: "fpf:200",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf",
        phase_name: "1.ª Fase",
        group_name: "Série B"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(0);
  });
  test("ignora jogos com o mesmo identificador FPF", () => {
    const matches = [
      {
        id: 100,
        competition_id: 5,
        external_id: "fpf:123456",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-21T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf"
      },
      {
        id: 200,
        competition_id: 5,
        external_id: "fpf:123456",
        home_team: "ASM Vila Marim",
        away_team: "Club de Vila Real",
        played_at: "2026-11-22T10:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(0);
  });
  test("sinaliza jogo agendado duplicado de jogo realizado", () => {
    const matches = [
      {
        id: 449,
        competition_id: 6,
        fpf_competition_id: 29882,
        external_id: "fpf:2898528092",
        home_team: "Gd Vilar Perdizes",
        away_team: "Juv. Pedras Salgadas Adrc",
        played_at: "2026-12-20T15:00:00.000Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        source: "fpf"
      },
      {
        id: 109055,
        competition_id: 6,
        external_id: "fpf:2586455",
        home_team: "Gd Vilar Perdizes",
        away_team: "Juv. Pedras Salgadas Adrc",
        played_at: "2026-12-19T00:00:00.000Z",
        status: "played",
        home_score: 2,
        away_score: 1,
        source: "fpf"
      }
    ];

    const result = auditMatchReschedules(matches);

    expect(result.candidates).toHaveLength(1);

    expect(result.candidates[0]).toMatchObject({
      competitionId: 6,
      matchIds: [449, 109055],
      status: "pending_review"
    });
  });
});
