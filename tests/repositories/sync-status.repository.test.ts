const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import {
  getSyncStatus,
  markSuccessfulSync
} from "../../src/repositories/sync-status.repository";

describe("sync-status.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("guarda a ultima sincronizacao bem-sucedida", async () => {
    const lastSuccessAt =
      new Date("2026-11-29T00:12:35.826Z");

    const updatedAt =
      new Date("2026-11-29T00:12:35.826Z");

    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [
        {
          source: "fpf",
          last_success_at: lastSuccessAt,
          competitions_synced: 32,
          matches_saved: 2088,
          failed: 0,
          updated_at: updatedAt
        }
      ]
    });

    const result =
      await markSuccessfulSync(
        "fpf",
        32,
        2088,
        0
      );

    expect(mockQuery)
      .toHaveBeenCalledTimes(1);

    const [sql, params] =
      mockQuery.mock.calls[0];

    expect(sql)
      .toContain(
        "INSERT INTO sync_status"
      );

    expect(sql)
      .toContain(
        "ON CONFLICT (source)"
      );

    expect(params)
      .toEqual([
        "fpf",
        32,
        2088,
        0
      ]);

    expect(result).toEqual({
      source: "fpf",
      lastSuccessAt,
      competitionsSynced: 32,
      matchesSaved: 2088,
      failed: 0,
      updatedAt
    });
  });

  it("devolve o estado da sincronizacao FPF", async () => {
    const lastSuccessAt =
      new Date("2026-11-29T00:12:35.826Z");

    const updatedAt =
      new Date("2026-11-29T00:12:35.826Z");

    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [
        {
          source: "fpf",
          last_success_at: lastSuccessAt,
          competitions_synced: 32,
          matches_saved: 2088,
          failed: 0,
          updated_at: updatedAt
        }
      ]
    });

    const result =
      await getSyncStatus("fpf");

    expect(mockQuery)
      .toHaveBeenCalledWith(
        expect.stringContaining(
          "FROM sync_status"
        ),
        ["fpf"]
      );

    expect(result).toEqual({
      source: "fpf",
      lastSuccessAt,
      competitionsSynced: 32,
      matchesSaved: 2088,
      failed: 0,
      updatedAt
    });
  });

  it("devolve null quando ainda nao existe sincronizacao", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 0,
      rows: []
    });

    const result =
      await getSyncStatus("fpf");

    expect(result).toBeNull();
  });
});