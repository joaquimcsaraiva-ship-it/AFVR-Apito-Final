const mockRunFpfBulkSync = jest.fn();
const mockEvaluateFpfSyncSchedule = jest.fn();
const mockStartSyncRun = jest.fn();
const mockFinishSyncRun = jest.fn();
const mockRecordFinishedSyncRun = jest.fn();

jest.mock(
  "../../src/services/fpf-bulk-sync.service",
  () => ({
    runFpfBulkSync:
      mockRunFpfBulkSync
  })
);

jest.mock(
  "../../src/services/fpf-sync-schedule.service",
  () => ({
    evaluateFpfSyncSchedule:
      mockEvaluateFpfSyncSchedule
  })
);

jest.mock(
  "../../src/repositories/sync-run-history.repository",
  () => ({
    startSyncRun:
      mockStartSyncRun,
    finishSyncRun:
      mockFinishSyncRun,
    recordFinishedSyncRun:
      mockRecordFinishedSyncRun
  })
);

import {
  main
} from "../../src/scripts/sync-fpf-automatic";

describe("sync-fpf-automatic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.exitCode = undefined;

    mockRecordFinishedSyncRun
      .mockResolvedValue({});

    mockFinishSyncRun
      .mockResolvedValue({});

    mockStartSyncRun.mockResolvedValue({
      id: 501
    });
  });

  test("regista skipped fora da janela permitida", async () => {
    mockEvaluateFpfSyncSchedule.mockReturnValue({
      allowed: false,
      reason: "Fora dos horários dos dias úteis.",
      localTime: {
        weekday: "Tue",
        hour: 14,
        minute: 0
      }
    });

    await main();

    expect(mockRecordFinishedSyncRun)
      .toHaveBeenCalledWith(
        "fpf",
        "skipped",
        "Fora dos horários dos dias úteis."
      );

    expect(mockStartSyncRun)
      .not
      .toHaveBeenCalled();

    expect(mockRunFpfBulkSync)
      .not
      .toHaveBeenCalled();
  });

  test("regista completed quando a sincronizacao termina", async () => {
    mockEvaluateFpfSyncSchedule.mockReturnValue({
      allowed: true,
      reason: "Horário de sincronização em dia útil.",
      localTime: {
        weekday: "Tue",
        hour: 9,
        minute: 0
      }
    });

    mockRunFpfBulkSync.mockResolvedValue({
      state: "completed",
      associationId: 236,
      seasonId: 106,
      total: 2,
      completed: 2,
      competitionsSynced: 2,
      matchesSaved: 4,
      failed: 0,
      errors: []
    });

    await main();

    expect(mockStartSyncRun)
      .toHaveBeenCalledWith("fpf");

    expect(mockRunFpfBulkSync)
      .toHaveBeenCalledWith(
        236,
        106
      );

    expect(mockFinishSyncRun)
      .toHaveBeenCalledWith(
        501,
        "completed",
        2,
        4,
        0,
        null
      );
  });
  test("regista failed quando a sincronizacao devolve falha", async () => {
    mockEvaluateFpfSyncSchedule.mockReturnValue({
      allowed: true,
      reason: "Horário de sincronização em dia útil.",
      localTime: {
        weekday: "Tue",
        hour: 18,
        minute: 0
      }
    });

    mockRunFpfBulkSync.mockResolvedValue({
      state: "failed",
      associationId: 236,
      seasonId: 106,
      total: 3,
      completed: 3,
      competitionsSynced: 2,
      matchesSaved: 5,
      failed: 1,
      errors: ["Falha de teste"]
    });

    await main();

    expect(mockFinishSyncRun)
      .toHaveBeenCalledWith(
        501,
        "failed",
        2,
        5,
        1,
        "Falha de teste"
      );

    expect(process.exitCode)
      .toBe(1);
  });

  test("regista blocked quando outra sincronizacao esta em curso", async () => {
    mockEvaluateFpfSyncSchedule.mockReturnValue({
      allowed: true,
      reason: "Horário de sincronização em dia útil.",
      localTime: {
        weekday: "Tue",
        hour: 18,
        minute: 0
      }
    });

    mockRunFpfBulkSync.mockRejectedValue(
      new Error(
        "Já existe uma sincronização FPF em curso noutro processo."
      )
    );

    await main();

    expect(mockFinishSyncRun)
      .toHaveBeenCalledWith(
        501,
        "blocked",
        0,
        0,
        0,
        "Já existe uma sincronização FPF em curso noutro processo."
      );

    expect(process.exitCode)
      .toBe(1);
  });
});