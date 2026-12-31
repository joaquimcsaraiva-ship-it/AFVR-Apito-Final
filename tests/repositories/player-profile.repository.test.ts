const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import {
  getPlayerProfileByFpfId
} from "../../src/repositories/player-profile.repository";

describe("player-profile.repository", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rejeita identificadores FPF invalidos", async () => {
    expect(await getPlayerProfileByFpfId(0)).toBeNull();
    expect(await getPlayerProfileByFpfId(-1)).toBeNull();
    expect(await getPlayerProfileByFpfId(1.5)).toBeNull();
    expect(await getPlayerProfileByFpfId(NaN)).toBeNull();

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("devolve null quando o perfil nao existe", async () => {
    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    const result = await getPlayerProfileByFpfId(4534238);

    expect(result).toBeNull();
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("devolve perfil sem fotografia", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: "1",
        fpfPlayerId: "4534238",
        displayName: "Daniel Pereira",
        photoUrl: null
      }]
    });

    const result = await getPlayerProfileByFpfId(4534238);

    expect(result).toEqual({
      id: 1,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira",
      photoUrl: null
    });
  });

  it("consulta apenas fotografias autorizadas", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: "1",
        fpfPlayerId: "4534238",
        displayName: "Daniel Pereira",
        photoUrl: "https://example.invalid/photo.jpg"
      }]
    });

    const result = await getPlayerProfileByFpfId(4534238);

    expect(result?.photoUrl).toBe(
      "https://example.invalid/photo.jpg"
    );

    const sql = mockQuery.mock.calls[0][0];

    expect(sql).toContain("photo_authorized = TRUE");
    expect(sql).toContain(
      "photo_authorization_revoked_at IS NULL"
    );
    expect(sql).toContain(
      "photo_authorization_expires_at > NOW()"
    );
  });

  it("utiliza consulta parametrizada", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    await getPlayerProfileByFpfId(4534238);

    expect(mockQuery.mock.calls[0][1]).toEqual([
      4534238
    ]);
  });
});