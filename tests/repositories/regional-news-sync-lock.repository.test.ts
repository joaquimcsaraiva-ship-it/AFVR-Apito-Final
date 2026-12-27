const mockQuery = jest.fn();
const mockRelease = jest.fn();
const mockConnect = jest.fn();

const mockClient = {
  query: mockQuery,
  release: mockRelease
};

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    connect: mockConnect
  }
}));

import {
  tryAcquireRegionalNewsSyncLock
} from "../../src/repositories/regional-news-sync-lock.repository";

describe("regional-news-sync-lock.repository", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockConnect.mockResolvedValue(mockClient);
  });

  it("adquire e liberta o bloqueio regional", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ acquired: true }] })
      .mockResolvedValueOnce({ rows: [{ pg_advisory_unlock: true }] });

    const lock = await tryAcquireRegionalNewsSyncLock();

    expect(lock).not.toBeNull();
    expect(mockQuery).toHaveBeenNthCalledWith(
      1,
      "SELECT pg_try_advisory_lock($1) AS acquired",
      [236107]
    );

    await lock!.release();

    expect(mockQuery).toHaveBeenNthCalledWith(
      2,
      "SELECT pg_advisory_unlock($1)",
      [236107]
    );
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("devolve null quando o bloqueio está ocupado", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ acquired: false }]
    });

    const lock = await tryAcquireRegionalNewsSyncLock();

    expect(lock).toBeNull();
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("liberta a ligação quando a aquisição falha", async () => {
    mockQuery.mockRejectedValue(new Error("Falha PostgreSQL"));

    await expect(
      tryAcquireRegionalNewsSyncLock()
    ).rejects.toThrow("Falha PostgreSQL");

    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("liberta a ligação mesmo quando o unlock falha", async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ acquired: true }] })
      .mockRejectedValueOnce(new Error("Falha no unlock"));

    const lock = await tryAcquireRegionalNewsSyncLock();

    await expect(lock!.release()).rejects.toThrow(
      "Falha no unlock"
    );

    expect(mockRelease).toHaveBeenCalledTimes(1);
  });
});