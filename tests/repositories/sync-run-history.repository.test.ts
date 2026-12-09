const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import {
  finishSyncRun,
  listRecentSyncRuns,
  recordFinishedSyncRun,
  startSyncRun
} from "../../src/repositories/sync-run-history.repository";

describe("sync-run-history.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("regista o inicio de uma sincronizacao", async () => {
    const startedAt =
      new Date("2026-12-08T09:00:00.000Z");

    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [
        {
          id: 101,
          source: "fpf",
          status: "running",
          started_at: startedAt,
          finished_at: null,
          competitions_synced: 0,
          matches_saved: 0,
          failed: 0,
          message: null
        }
      ]
    });

    const result =
      await startSyncRun("fpf");

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          "INSERT INTO sync_run_history"
        ),
        ["fpf"]
      );

    expect(result).toEqual({
      id: 101,
      source: "fpf",
      status: "running",
      startedAt,
      finishedAt: null,
      competitionsSynced: 0,
      matchesSaved: 0,
      failed: 0,
      message: null
    });
  });

  test("termina uma sincronizacao com sucesso", async () => {
    const startedAt =
      new Date("2026-12-08T09:00:00.000Z");

    const finishedAt =
      new Date("2026-12-08T09:03:00.000Z");

    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [
        {
          id: 101,
          source: "fpf",
          status: "completed",
          started_at: startedAt,
          finished_at: finishedAt,
          competitions_synced: 32,
          matches_saved: 14,
          failed: 0,
          message: null
        }
      ]
    });

    const result =
      await finishSyncRun(
        101,
        "completed",
        32,
        14,
        0
      );

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          "UPDATE sync_run_history"
        ),
        [
          101,
          "completed",
          32,
          14,
          0,
          null
        ]
      );

    expect(result.status)
      .toBe("completed");

    expect(result.competitionsSynced)
      .toBe(32);

    expect(result.matchesSaved)
      .toBe(14);
  });

  test("regista uma sincronizacao falhada", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [
        {
          id: 102,
          source: "fpf",
          status: "failed",
          started_at:
            new Date("2026-12-08T18:00:00.000Z"),
          finished_at:
            new Date("2026-12-08T18:01:00.000Z"),
          competitions_synced: 3,
          matches_saved: 8,
          failed: 1,
          message: "Falha de teste"
        }
      ]
    });

    const result =
      await finishSyncRun(
        102,
        "failed",
        3,
        8,
        1,
        "Falha de teste"
      );

    expect(result).toMatchObject({
      id: 102,
      status: "failed",
      competitionsSynced: 3,
      matchesSaved: 8,
      failed: 1,
      message: "Falha de teste"
    });
  });

  test("falha quando a execucao nao existe", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 0,
      rows: []
    });

    await expect(
      finishSyncRun(
        999,
        "completed",
        0,
        0,
        0
      )
    ).rejects.toThrow(
      "Execução de sincronização 999 não encontrada."
    );
  });
  test("regista uma sincronizacao ignorada", async () => {
    const now =
      new Date("2026-12-08T14:00:00.000Z");

    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [
        {
          id: 103,
          source: "fpf",
          status: "skipped",
          started_at: now,
          finished_at: now,
          competitions_synced: 0,
          matches_saved: 0,
          failed: 0,
          message: "Fora dos horários dos dias úteis."
        }
      ]
    });

    const result =
      await recordFinishedSyncRun(
        "fpf",
        "skipped",
        "Fora dos horários dos dias úteis."
      );

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          "INSERT INTO sync_run_history"
        ),
        [
          "fpf",
          "skipped",
          "Fora dos horários dos dias úteis."
        ]
      );

    expect(result.status)
      .toBe("skipped");
  });

  test("regista uma sincronizacao bloqueada", async () => {
    const now =
      new Date("2026-12-08T18:00:00.000Z");

    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [
        {
          id: 104,
          source: "fpf",
          status: "blocked",
          started_at: now,
          finished_at: now,
          competitions_synced: 0,
          matches_saved: 0,
          failed: 0,
          message:
            "Já existe uma sincronização FPF em curso noutro processo."
        }
      ]
    });

    const result =
      await recordFinishedSyncRun(
        "fpf",
        "blocked",
        "Já existe uma sincronização FPF em curso noutro processo."
      );

    expect(result).toMatchObject({
      id: 104,
      source: "fpf",
      status: "blocked",
      message:
        "Já existe uma sincronização FPF em curso noutro processo."
    });
  });
  test("lista as sincronizacoes recentes da fonte", async () => {
    const newest =
      new Date("2026-12-08T18:00:00.000Z");

    const previous =
      new Date("2026-12-08T09:00:00.000Z");

    mockQuery.mockResolvedValue({
      rowCount: 2,
      rows: [
        {
          id: 202,
          source: "fpf",
          status: "completed",
          started_at: newest,
          finished_at: newest,
          competitions_synced: 32,
          matches_saved: 7,
          failed: 0,
          message: null
        },
        {
          id: 201,
          source: "fpf",
          status: "skipped",
          started_at: previous,
          finished_at: previous,
          competitions_synced: 0,
          matches_saved: 0,
          failed: 0,
          message: "Fora dos horarios dos dias uteis."
        }
      ]
    });

    const result =
      await listRecentSyncRuns("fpf", 20);

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          "ORDER BY started_at DESC, id DESC"
        ),
        ["fpf", 20]
      );

    expect(result).toHaveLength(2);

    expect(result[0]).toMatchObject({
      id: 202,
      source: "fpf",
      status: "completed",
      competitionsSynced: 32,
      matchesSaved: 7,
      failed: 0
    });

    expect(result[1]).toMatchObject({
      id: 201,
      status: "skipped"
    });
  });

});