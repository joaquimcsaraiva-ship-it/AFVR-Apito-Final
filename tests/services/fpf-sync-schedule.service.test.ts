import {
  evaluateFpfSyncSchedule,
  getLisbonDateTime
} from "../../src/services/fpf-sync-schedule.service";

describe("fpf-sync-schedule.service", () => {
  test("converte hora UTC de inverno para Lisboa", () => {
    const result =
      getLisbonDateTime(
        new Date("2026-12-08T09:00:00.000Z")
      );

    expect(result).toEqual({
      weekday: "Tue",
      hour: 9,
      minute: 0
    });
  });

  test("converte hora UTC de verao para Lisboa", () => {
    const result =
      getLisbonDateTime(
        new Date("2026-07-07T08:00:00.000Z")
      );

    expect(result).toEqual({
      weekday: "Tue",
      hour: 9,
      minute: 0
    });
  });

  test("permite as 09:00 de um dia util", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-08T09:00:00.000Z")
      );

    expect(decision.allowed).toBe(true);
  });

  test("permite as 18:00 de um dia util", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-08T18:00:00.000Z")
      );

    expect(decision.allowed).toBe(true);
  });

  test("recusa horario intermÃ©dio num dia util", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-08T14:00:00.000Z")
      );

    expect(decision.allowed).toBe(false);
  });

  test("permite fim de semana dentro da janela", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-12T11:15:00.000Z")
      );

    expect(decision.allowed).toBe(true);
  });

  test("recusa fim de semana antes das 11:00", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-12T10:45:00.000Z")
      );

    expect(decision.allowed).toBe(false);
  });

  test("ajusta janela de fim de semana no horario de verao", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-07-11T10:15:00.000Z")
      );

    expect(decision.allowed).toBe(true);

    expect(decision.localTime).toEqual({
      weekday: "Sat",
      hour: 11,
      minute: 15
    });
  });
test("permite fim de semana exatamente as 20:00", () => {
  const decision =
    evaluateFpfSyncSchedule(
      new Date("2026-12-12T20:00:00.000Z")
    );

  expect(decision.allowed).toBe(true);

  expect(decision.localTime).toEqual({
    weekday: "Sat",
    hour: 20,
    minute: 0
  });
});

test("recusa fim de semana depois das 20:00", () => {
  const decision =
    evaluateFpfSyncSchedule(
      new Date("2026-12-12T20:15:00.000Z")
    );

  expect(decision.allowed).toBe(false);

  expect(decision.localTime).toEqual({
    weekday: "Sat",
    hour: 20,
    minute: 15
  });
});
  test("permite as 20:00 de fim de semana no horario de verao", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-07-11T19:00:00.000Z")
      );

    expect(decision.allowed).toBe(true);

    expect(decision.localTime).toEqual({
      weekday: "Sat",
      hour: 20,
      minute: 0
    });
  });
  test("aceita apenas os disparos corretos do cron em dias uteis no inverno", () => {
    const cases = [
      {
        utc: "2026-12-08T08:00:00.000Z",
        allowed: false
      },
      {
        utc: "2026-12-08T09:00:00.000Z",
        allowed: true
      },
      {
        utc: "2026-12-08T17:00:00.000Z",
        allowed: false
      },
      {
        utc: "2026-12-08T18:00:00.000Z",
        allowed: true
      }
    ];

    for (const testCase of cases) {
      const decision =
        evaluateFpfSyncSchedule(
          new Date(testCase.utc)
        );

      expect(decision.allowed)
        .toBe(testCase.allowed);
    }
  });
  test("aceita apenas os disparos corretos do cron em dias uteis no verao", () => {
    const cases = [
      {
        utc: "2026-07-07T08:00:00.000Z",
        allowed: true
      },
      {
        utc: "2026-07-07T09:00:00.000Z",
        allowed: false
      },
      {
        utc: "2026-07-07T17:00:00.000Z",
        allowed: true
      },
      {
        utc: "2026-07-07T18:00:00.000Z",
        allowed: false
      }
    ];

    for (const testCase of cases) {
      const decision =
        evaluateFpfSyncSchedule(
          new Date(testCase.utc)
        );

      expect(decision.allowed)
        .toBe(testCase.allowed);
    }
  });
  test("tolera pequeno atraso no arranque das 09:00 em dia util", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-08T09:02:00.000Z")
      );

    expect(decision.allowed).toBe(true);
  });

  test("tolera pequeno atraso no arranque das 18:00 em dia util", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-08T18:03:00.000Z")
      );

    expect(decision.allowed).toBe(true);
  });

  test("recusa atraso superior a cinco minutos em dia util", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-08T09:06:00.000Z")
      );

    expect(decision.allowed).toBe(false);
  });

  test("tolera pequeno atraso num disparo de 15 minutos ao fim de semana", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-12T11:17:00.000Z")
      );

    expect(decision.allowed).toBe(true);
  });

  test("recusa minuto fora da tolerancia ao fim de semana", () => {
    const decision =
      evaluateFpfSyncSchedule(
        new Date("2026-12-12T11:21:00.000Z")
      );

    expect(decision.allowed).toBe(false);
  });
});
