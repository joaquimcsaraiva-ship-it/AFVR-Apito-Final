const mockQuery = jest.fn();
const mockRelease = jest.fn();

const mockClient = {
  query: mockQuery,
  release: mockRelease
};

const mockConnect = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    connect: mockConnect
  }
}));

import {
  tryAcquireFpfSyncLock
} from "../../src/repositories/fpf-sync-lock.repository";

describe("fpf-sync-lock.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockConnect.mockResolvedValue(mockClient);
  });

  it("adquire e liberta o bloqueio FPF", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [{ acquired: true }]
      })
      .mockResolvedValueOnce({
        rows: [{ pg_advisory_unlock: true }]
      });

    const lock =
      await tryAcquireFpfSyncLock();

    expect(lock).not.toBeNull();

    expect(mockConnect)
      .toHaveBeenCalledTimes(1);

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        1,
        "SELECT pg_try_advisory_lock($1) AS acquired",
        [236106]
      );

    await lock!.release();

    expect(mockQuery)
      .toHaveBeenNthCalledWith(
        2,
        "SELECT pg_advisory_unlock($1)",
        [236106]
      );

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });

  it("devolve null quando o bloqueio ja esta ocupado", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ acquired: false }]
    });

    const lock =
      await tryAcquireFpfSyncLock();

    expect(lock).toBeNull();

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });

  it("liberta a ligacao quando ocorre erro ao adquirir", async () => {
    mockQuery.mockRejectedValue(
      new Error("Falha PostgreSQL")
    );

    await expect(
      tryAcquireFpfSyncLock()
    ).rejects.toThrow(
      "Falha PostgreSQL"
    );

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });

  it("liberta a ligacao mesmo se o unlock falhar", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [{ acquired: true }]
      })
      .mockRejectedValueOnce(
        new Error("Falha no unlock")
      );

    const lock =
      await tryAcquireFpfSyncLock();

    await expect(
      lock!.release()
    ).rejects.toThrow(
      "Falha no unlock"
    );

    expect(mockRelease)
      .toHaveBeenCalledTimes(1);
  });
});