import pool from "../../src/config/database";

import {
  hasValidPlayerPhotoAuthorization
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

});