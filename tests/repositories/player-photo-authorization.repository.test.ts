import pool from "../../src/config/database";

import {
  hasValidPlayerPhotoAuthorization,
  reviewPlayerPhotoAuthorization
} from "../../src/repositories/player-photo-authorization.repository";

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: jest.fn()
  }
}));

const mockQuery = pool.query as jest.Mock;

describe("Player Photo Authorization Repository", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejeita identificadores FPF inválidos", async () => {
    const result = await hasValidPlayerPhotoAuthorization(0);

    expect(result).toBe(false);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("aceita uma autorização aprovada e válida", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ hasAuthorization: true }]
    });

    const result =
      await hasValidPlayerPhotoAuthorization(4534238);

    expect(result).toBe(true);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("status = 'approved'"),
      [4534238]
    );
  });

  it("rejeita autorizações não aprovadas", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ hasAuthorization: false }]
    });

    const result =
      await hasValidPlayerPhotoAuthorization(4534238);

    expect(result).toBe(false);
  });

  it("verifica se a autorização não foi revogada", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ hasAuthorization: false }]
    });

    await hasValidPlayerPhotoAuthorization(4534238);

    const sql = mockQuery.mock.calls[0][0] as string;

    expect(sql).toContain("revoked_at IS NULL");
  });

  it("verifica a validade temporal da autorização", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ hasAuthorization: false }]
    });

    await hasValidPlayerPhotoAuthorization(4534238);

    const sql = mockQuery.mock.calls[0][0] as string;

    expect(sql).toContain(
      "authorization_expires_at > NOW()"
    );
  });
it("aprova uma autorizacao fotografica pendente", async () => {
  mockQuery.mockResolvedValueOnce({
    rowCount: 1,
    rows: [{ id: 10 }]
  });

  const result = await reviewPlayerPhotoAuthorization({
    authorizationId: 10,
    decision: "approved",
    reviewedBy: "Test Admin"
  });

  expect(result).toBe(true);

  expect(mockQuery).toHaveBeenCalledWith(
    expect.stringContaining(
      "AND status = 'pending'"
    ),
    [10, "approved", "Test Admin"]
  );

  const sql = mockQuery.mock.calls[0][0] as string;

  expect(sql).toContain(
    "photo_sha256 IS NOT NULL"
  );

  expect(sql).toContain(
    "reviewed_at = NOW()"
  );
});
it("rejeita uma autorizacao fotografica pendente", async () => {
  mockQuery.mockResolvedValueOnce({
    rowCount: 1,
    rows: [{ id: 10 }]
  });

  const result = await reviewPlayerPhotoAuthorization({
    authorizationId: 10,
    decision: "rejected",
    reviewedBy: "Test Admin"
  });

  expect(result).toBe(true);

  expect(mockQuery).toHaveBeenCalledWith(
    expect.stringContaining(
      "AND status = 'pending'"
    ),
    [10, "rejected", "Test Admin"]
  );
});
it("bloqueia aprovacao sem SHA-256", async () => {
  mockQuery.mockResolvedValueOnce({
    rowCount: 0,
    rows: []
  });

  const result = await reviewPlayerPhotoAuthorization({
    authorizationId: 10,
    decision: "approved",
    reviewedBy: "Test Admin"
  });

  expect(result).toBe(false);

  const sql = mockQuery.mock.calls[0][0] as string;

  expect(sql).toContain(
    "photo_sha256 IS NOT NULL"
  );
});
it("nao altera autorizacao ja decidida", async () => {
  mockQuery.mockResolvedValueOnce({
    rowCount: 0,
    rows: []
  });

  const result = await reviewPlayerPhotoAuthorization({
    authorizationId: 10,
    decision: "approved",
    reviewedBy: "Test Admin"
  });

  expect(result).toBe(false);

  expect(mockQuery).toHaveBeenCalledWith(
    expect.stringContaining(
      "AND status = 'pending'"
    ),
    [10, "approved", "Test Admin"]
  );
});
it("rejeita dados invalidos de revisao", async () => {
  await expect(
    reviewPlayerPhotoAuthorization({
      authorizationId: 0,
      decision: "approved",
      reviewedBy: "Test Admin"
    })
  ).rejects.toThrow("INVALID_AUTHORIZATION_ID");

  await expect(
    reviewPlayerPhotoAuthorization({
      authorizationId: 10,
      decision: "invalid" as "approved",
      reviewedBy: "Test Admin"
    })
  ).rejects.toThrow("INVALID_AUTHORIZATION_DECISION");

  await expect(
    reviewPlayerPhotoAuthorization({
      authorizationId: 10,
      decision: "approved",
      reviewedBy: " "
    })
  ).rejects.toThrow("INVALID_REVIEW_ACTOR");

  expect(mockQuery).not.toHaveBeenCalled();
});
});