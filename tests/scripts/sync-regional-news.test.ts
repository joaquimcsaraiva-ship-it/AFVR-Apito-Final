const mockSyncRegionalNews = jest.fn();
const mockStartSyncRun = jest.fn();
const mockFinishSyncRun = jest.fn();
const mockRecordFinishedSyncRun = jest.fn();

jest.mock("../../src/services/regional-news-sync.service", () => ({
  syncRegionalNews: (...args: unknown[]) =>
    mockSyncRegionalNews(...args)
}));

jest.mock("../../src/repositories/sync-run-history.repository", () => ({
  startSyncRun: (...args: unknown[]) =>
    mockStartSyncRun(...args),
  finishSyncRun: (...args: unknown[]) =>
    mockFinishSyncRun(...args),
  recordFinishedSyncRun: (...args: unknown[]) =>
    mockRecordFinishedSyncRun(...args)
}));

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    end: jest.fn()
  }
}));

import { main } from "../../src/scripts/sync-regional-news";

describe("sync-regional-news script", () => {
  const originalArgv = [...process.argv];

  afterEach(() => {
    process.argv = [...originalArgv];
  });
  beforeEach(() => {
    jest.resetAllMocks();
    mockStartSyncRun.mockResolvedValue({ id: 1 });
    mockFinishSyncRun.mockResolvedValue({});
  });

  it("regista uma sincronização concluída", async () => {
    process.argv = [...originalArgv, "--execute"];
    mockSyncRegionalNews.mockResolvedValue({
      sourcesProcessed: 1,
      articlesSaved: 5,
      associationsSaved: 8
    });

    await main();

    expect(mockStartSyncRun)
      .toHaveBeenCalledWith("regional-news");

    expect(mockFinishSyncRun)
      .toHaveBeenCalledWith(
        1,
        "completed",
        0,
        0,
        0,
        JSON.stringify({
          sourcesProcessed: 1,
          articlesSaved: 5,
          associationsSaved: 8
        })
      );
  });
  it("regista uma sincronização falhada", async () => {
    process.argv = [...originalArgv, "--execute"];

    mockSyncRegionalNews.mockRejectedValue(
      new Error("Falha na sincronização")
    );

    await expect(main()).rejects.toThrow(
      "Falha na sincronização"
    );

    expect(mockFinishSyncRun).toHaveBeenCalledWith(
      1,
      "failed",
      0,
      0,
      1,
      "Falha na sincronização"
    );
  });
  it("regista uma sincronização bloqueada", async () => {
    process.argv = [...originalArgv, "--execute"];

    mockSyncRegionalNews.mockRejectedValue(
      new Error("Já existe uma sincronização regional em curso.")
    );

    await expect(main()).rejects.toThrow(
      "Já existe uma sincronização regional em curso."
    );

    expect(mockFinishSyncRun).toHaveBeenCalledWith(
      1,
      "blocked",
      0,
      0,
      0,
      "Já existe uma sincronização regional em curso."
    );
  });
  it("executa sem lista de clubes quando test-clubs não é indicado", async () => {
    process.argv = [...originalArgv, "--execute"];

    mockSyncRegionalNews.mockResolvedValue({
      sourcesProcessed: 1,
      articlesSaved: 0,
      associationsSaved: 0
    });

    await main();

    expect(mockSyncRegionalNews)
      .toHaveBeenCalledWith(undefined);
  });
  it("utiliza a lista controlada com --test-clubs", async () => {
    process.argv = [
      ...originalArgv,
      "--execute",
      "--test-clubs"
    ];

    mockSyncRegionalNews.mockResolvedValue({
      sourcesProcessed: 1,
      articlesSaved: 5,
      associationsSaved: 8
    });

    await main();

    expect(mockSyncRegionalNews).toHaveBeenCalledWith([
      "SC Mesão Frio",
      "SC Vila Real",
      "Gd Vilar Perdizes",
      "Juv. Pedras Salgadas Adrc"
    ]);
  });
});