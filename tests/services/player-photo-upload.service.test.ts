import { createHash } from "crypto";

import {
  listPlayerPhotoAuthorizations
} from "../../src/repositories/player-photo-authorization.repository";

import {
  uploadProtectedPlayerPhoto
} from "../../src/services/player-photo-storage.service";

import {
  uploadAuthorizedPlayerPhoto
} from "../../src/services/player-photo-upload.service";

jest.mock(
  "../../src/repositories/player-photo-authorization.repository",
  () => ({
    listPlayerPhotoAuthorizations: jest.fn()
  })
);

jest.mock(
  "../../src/services/player-photo-storage.service",
  () => ({
    uploadProtectedPlayerPhoto: jest.fn()
  })
);

const mockList =
  listPlayerPhotoAuthorizations as jest.Mock;

const mockUpload =
  uploadProtectedPlayerPhoto as jest.Mock;

describe("Player Photo Upload Service", () => {

  const playerId = 4534238;
  const buffer = Buffer.from("test-photo-content");

  const sha256 = createHash("sha256")
    .update(buffer)
    .digest("hex");

  const validAuthorization = {
    id: 10,
    fpfPlayerId: playerId,
    photoSource: "FPF",
    photoSha256: sha256,
    evidenceReference: "TEST-EVIDENCE",
    authorizedBy: "Test Admin",
    authorizationScope: "armazenamento",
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

  it("permite carregamento com autorizacao valida", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    mockUpload.mockResolvedValue({
      fpfPlayerId: playerId,
      assetId: "test-asset",
      publicId: "test-public-id",
      format: "webp",
      deliveryType: "authenticated"
    });

    const result = await uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer
    });

    expect(mockUpload).toHaveBeenCalledWith(
      playerId,
      buffer,
      true
    );

    expect(result.authorizationId).toBe(10);
    expect(result.sha256).toBe(sha256);
  });

  it("rejeita fotografia com hash diferente", async () => {
    mockList.mockResolvedValue([
      {
        ...validAuthorization,
        photoSha256: "b".repeat(64)
      }
    ]);

    await expect(
      uploadAuthorizedPlayerPhoto({
        fpfPlayerId: playerId,
        photoSource: "FPF",
        buffer
      })
    ).rejects.toThrow(
      "PLAYER_PHOTO_AUTHORIZATION_REQUIRED"
    );

    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("rejeita autorizacao pendente", async () => {
    mockList.mockResolvedValue([
      {
        ...validAuthorization,
        status: "pending"
      }
    ]);

    await expect(
      uploadAuthorizedPlayerPhoto({
        fpfPlayerId: playerId,
        photoSource: "FPF",
        buffer
      })
    ).rejects.toThrow(
      "PLAYER_PHOTO_AUTHORIZATION_REQUIRED"
    );

    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("rejeita autorizacao expirada", async () => {
    mockList.mockResolvedValue([
      {
        ...validAuthorization,
        authorizationExpiresAt:
          new Date("2020-01-01")
      }
    ]);

    await expect(
      uploadAuthorizedPlayerPhoto({
        fpfPlayerId: playerId,
        photoSource: "FPF",
        buffer
      })
    ).rejects.toThrow(
      "PLAYER_PHOTO_AUTHORIZATION_REQUIRED"
    );
  });

  it("rejeita origem diferente", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    await expect(
      uploadAuthorizedPlayerPhoto({
        fpfPlayerId: playerId,
        photoSource: "Sofascore",
        buffer
      })
    ).rejects.toThrow(
      "PLAYER_PHOTO_AUTHORIZATION_REQUIRED"
    );
  });

  it("rejeita autorizacao sem ambito de armazenamento", async () => {
    mockList.mockResolvedValue([
      {
        ...validAuthorization,
        authorizationScope: "publicacao"
      }
    ]);

    await expect(
      uploadAuthorizedPlayerPhoto({
        fpfPlayerId: playerId,
        photoSource: "FPF",
        buffer
      })
    ).rejects.toThrow(
      "PLAYER_PHOTO_AUTHORIZATION_REQUIRED"
    );

    expect(mockUpload).not.toHaveBeenCalled();
  });

});