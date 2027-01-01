import {
  listPlayerPhotoAuthorizations
} from "../../src/repositories/player-photo-authorization.repository";

import {
  checkPlayerPhotoPermission
} from "../../src/services/player-photo-authorization.service";

jest.mock(
  "../../src/repositories/player-photo-authorization.repository",
  () => ({
    listPlayerPhotoAuthorizations: jest.fn()
  })
);

const mockList =
  listPlayerPhotoAuthorizations as jest.Mock;

describe("Player Photo Authorization Service", () => {

  const playerId = 4534238;

  const validAuthorization = {
    id: 1,
    fpfPlayerId: playerId,
    photoSource: "FPF",
    evidenceReference: "TEST-EVIDENCE",
    authorizedBy: "Test Admin",
    authorizationScope: "armazenamento,publicacao",
    authorizationExpiresAt: null,
    status: "approved",
    reviewedBy: "Test Admin",
    reviewedAt: new Date(),
    revokedAt: null,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejeita identificadores inválidos", async () => {
    const result = await checkPlayerPhotoPermission({
      fpfPlayerId: 0,
      photoSource: "FPF",
      requiredScope: "armazenamento"
    });

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("INVALID_INPUT");
    expect(mockList).not.toHaveBeenCalled();
  });

  it("aceita autorização válida", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    const result = await checkPlayerPhotoPermission({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      requiredScope: "armazenamento"
    });

    expect(result).toEqual({
      allowed: true,
      authorizationId: 1,
      reason: "AUTHORIZED"
    });
  });

  it("rejeita autorização pendente", async () => {
    mockList.mockResolvedValue([
      {
        ...validAuthorization,
        status: "pending"
      }
    ]);

    const result = await checkPlayerPhotoPermission({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      requiredScope: "armazenamento"
    });

    expect(result.allowed).toBe(false);
  });

  it("rejeita autorização revogada", async () => {
    mockList.mockResolvedValue([
      {
        ...validAuthorization,
        status: "revoked",
        revokedAt: new Date()
      }
    ]);

    const result = await checkPlayerPhotoPermission({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      requiredScope: "armazenamento"
    });

    expect(result.allowed).toBe(false);
  });

  it("rejeita autorização expirada", async () => {
    mockList.mockResolvedValue([
      {
        ...validAuthorization,
        authorizationExpiresAt:
          new Date("2020-01-01")
      }
    ]);

    const result = await checkPlayerPhotoPermission({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      requiredScope: "armazenamento"
    });

    expect(result.allowed).toBe(false);
  });

  it("rejeita origem diferente", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    const result = await checkPlayerPhotoPermission({
      fpfPlayerId: playerId,
      photoSource: "Sofascore",
      requiredScope: "armazenamento"
    });

    expect(result.allowed).toBe(false);
  });

  it("rejeita âmbito não autorizado", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    const result = await checkPlayerPhotoPermission({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      requiredScope: "distribuicao"
    });

    expect(result.allowed).toBe(false);
  });

});