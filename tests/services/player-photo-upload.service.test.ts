import { createHash } from "crypto";

import {
  listPlayerPhotoAuthorizations
} from "../../src/repositories/player-photo-authorization.repository";

import {
  uploadProtectedPlayerPhoto,
  deleteProtectedPlayerPhoto
} from "../../src/services/player-photo-storage.service";

import {
  createPlayerPhotoUploadAudit,
  completePlayerPhotoUploadAudit,
  getPlayerPhotoUploadAuditById,
  markPlayerPhotoReconciliation
} from "../../src/repositories/player-photo-upload-audit.repository";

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
    uploadProtectedPlayerPhoto: jest.fn(),
    deleteProtectedPlayerPhoto: jest.fn()
  })
);

jest.mock(
  "../../src/repositories/player-photo-upload-audit.repository",
  () => ({
    createPlayerPhotoUploadAudit: jest.fn(),
    completePlayerPhotoUploadAudit: jest.fn(),
    getPlayerPhotoUploadAuditById: jest.fn(),
    markPlayerPhotoReconciliation: jest.fn()
  })
);

const mockList =
  listPlayerPhotoAuthorizations as jest.Mock;

const mockUpload =
  uploadProtectedPlayerPhoto as jest.Mock;
const mockDelete =
  deleteProtectedPlayerPhoto as jest.Mock;
const mockCreateAudit =
  createPlayerPhotoUploadAudit as jest.Mock;

const mockCompleteAudit =
  completePlayerPhotoUploadAudit as jest.Mock;
const mockGetAudit =
  getPlayerPhotoUploadAuditById as jest.Mock;
const mockMarkReconciliation =
  markPlayerPhotoReconciliation as jest.Mock;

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

  mockCreateAudit.mockResolvedValue({
    id: 100,
    status: "pending"
  });

  mockCompleteAudit.mockResolvedValue(true);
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
      buffer,
      performedBy: "Test Admin"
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
        buffer,
        performedBy: "Test Admin"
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
        buffer,
        performedBy: "Test Admin"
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
        buffer,
        performedBy: "Test Admin"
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
        buffer,
        performedBy: "Test Admin"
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
        buffer,
        performedBy: "Test Admin"
      })
    ).rejects.toThrow(
      "PLAYER_PHOTO_AUTHORIZATION_REQUIRED"
    );

    expect(mockUpload).not.toHaveBeenCalled();
  });
  it("cria auditoria antes do carregamento", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    mockUpload.mockResolvedValue({
      fpfPlayerId: playerId,
      assetId: "test-asset",
      publicId: "test-public-id",
      format: "webp",
      deliveryType: "authenticated"
    });

    await uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer,
      performedBy: "Test Admin"
    });

    expect(mockCreateAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        fpfPlayerId: playerId,
        photoSha256: sha256,
        authorizationId: 10,
        status: "pending",
        performedBy: "Test Admin"
      })
    );

    expect(mockCreateAudit.mock.invocationCallOrder[0])
      .toBeLessThan(
        mockUpload.mock.invocationCallOrder[0]
      );
  });
  it("conclui auditoria apos carregamento", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    mockUpload.mockResolvedValue({
      fpfPlayerId: playerId,
      assetId: "test-asset",
      publicId: "test-public-id",
      format: "webp",
      deliveryType: "authenticated"
    });

    await uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer,
      performedBy: "Test Admin"
    });

    expect(mockCompleteAudit).toHaveBeenCalledWith({
      auditId: 100,
      status: "completed",
      cloudinaryAssetId: "test-asset",
      cloudinaryPublicId: "test-public-id"
    });

    expect(mockUpload.mock.invocationCallOrder[0])
      .toBeLessThan(
        mockCompleteAudit.mock.invocationCallOrder[0]
      );
  });
  it("regista falha quando Cloudinary falha", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    mockUpload.mockRejectedValue(
      new Error("CLOUDINARY_UPLOAD_FAILED")
    );

    await expect(
      uploadAuthorizedPlayerPhoto({
        fpfPlayerId: playerId,
        photoSource: "FPF",
        buffer,
        performedBy: "Test Admin"
      })
    ).rejects.toThrow("CLOUDINARY_UPLOAD_FAILED");

    expect(mockCompleteAudit).toHaveBeenCalledWith({
      auditId: 100,
      status: "failed",
      errorCode: "CLOUDINARY_UPLOAD_FAILED"
    });
  });
  it("rejeita sucesso quando auditoria nao conclui", async () => {
    mockList.mockResolvedValue([validAuthorization]);

    mockUpload.mockResolvedValue({
      fpfPlayerId: playerId,
      assetId: "test-asset",
      publicId: "test-public-id",
      format: "webp",
      deliveryType: "authenticated"
    });

    mockCompleteAudit.mockResolvedValue(false);

    await expect(
      uploadAuthorizedPlayerPhoto({
        fpfPlayerId: playerId,
        photoSource: "FPF",
        buffer,
        performedBy: "Test Admin"
      })
    ).rejects.toThrow(
      "PLAYER_PHOTO_AUDIT_COMPLETION_FAILED"
    );
  });
it("nao elimina fotografia quando estado da auditoria e incerto", async () => {
  mockList.mockResolvedValue([validAuthorization]);

  mockUpload.mockResolvedValue({
    fpfPlayerId: playerId,
    assetId: "test-asset",
    publicId: "afvr-apito-final/players/pending/test-photo",
    format: "webp",
    deliveryType: "authenticated"
  });

  mockCompleteAudit.mockRejectedValueOnce(
    new Error("DATABASE_CONNECTION_LOST")
  );

  await expect(
    uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer,
      performedBy: "Test Admin"
    })
  ).rejects.toThrow(
    "PLAYER_PHOTO_AUDIT_STATUS_UNCERTAIN"
  );

  expect(mockUpload).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalled();
});
it("consulta auditoria concluida apos erro sem eliminar fotografia", async () => {
  mockList.mockResolvedValue([validAuthorization]);

  mockUpload.mockResolvedValue({
    fpfPlayerId: playerId,
    assetId: "test-asset",
    publicId: "afvr-apito-final/players/pending/test-photo",
    format: "webp",
    deliveryType: "authenticated"
  });

  mockCompleteAudit.mockRejectedValueOnce(
    new Error("DATABASE_CONNECTION_LOST")
  );

  mockGetAudit.mockResolvedValueOnce({
    id: 100,
    status: "completed",
    cloudinaryAssetId: "test-asset",
    cloudinaryPublicId:
      "afvr-apito-final/players/pending/test-photo"
  });

  await expect(
    uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer,
      performedBy: "Test Admin"
    })
  ).rejects.toThrow(
    "PLAYER_PHOTO_AUDIT_STATUS_UNCERTAIN"
  );

  expect(mockGetAudit).toHaveBeenCalledWith(100);
  expect(mockDelete).not.toHaveBeenCalled();
});
it("consulta auditoria pendente apos erro sem eliminar fotografia", async () => {
  mockList.mockResolvedValue([validAuthorization]);

  mockUpload.mockResolvedValue({
    fpfPlayerId: playerId,
    assetId: "test-asset",
    publicId: "afvr-apito-final/players/pending/test-photo",
    format: "webp",
    deliveryType: "authenticated"
  });

  mockCompleteAudit.mockRejectedValueOnce(
    new Error("DATABASE_CONNECTION_LOST")
  );

  mockGetAudit.mockResolvedValueOnce({
    id: 100,
    status: "pending",
    cloudinaryAssetId: null,
    cloudinaryPublicId: null
  });

  await expect(
    uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer,
      performedBy: "Test Admin"
    })
  ).rejects.toThrow(
    "PLAYER_PHOTO_AUDIT_STATUS_UNCERTAIN"
  );

  expect(mockGetAudit).toHaveBeenCalledWith(100);
  expect(mockDelete).not.toHaveBeenCalled();
});
it("marca auditoria pendente para reconciliacao apos erro", async () => {
  mockList.mockResolvedValue([validAuthorization]);

  mockUpload.mockResolvedValue({
    fpfPlayerId: playerId,
    assetId: "test-asset",
    publicId: "afvr-apito-final/players/pending/test-photo",
    format: "webp",
    deliveryType: "authenticated"
  });

  mockCompleteAudit.mockRejectedValueOnce(
    new Error("DATABASE_CONNECTION_LOST")
  );

  mockGetAudit.mockResolvedValueOnce({
    id: 100,
    status: "pending"
  });

  mockMarkReconciliation.mockResolvedValueOnce(true);

  await expect(
    uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer,
      performedBy: "Test Admin"
    })
  ).rejects.toThrow(
    "PLAYER_PHOTO_AUDIT_STATUS_UNCERTAIN"
  );

  expect(mockMarkReconciliation).toHaveBeenCalledWith({
    auditId: 100,
    cloudinaryAssetId: "test-asset",
    cloudinaryPublicId:
      "afvr-apito-final/players/pending/test-photo",
    errorCode: "AUDIT_COMPLETION_FAILED"
  });

  expect(mockDelete).not.toHaveBeenCalled();
});
it("preserva fotografia quando reconciliacao falha", async () => {
  mockList.mockResolvedValue([validAuthorization]);

  mockUpload.mockResolvedValue({
    fpfPlayerId: playerId,
    assetId: "test-asset",
    publicId: "afvr-apito-final/players/pending/test-photo",
    format: "webp",
    deliveryType: "authenticated"
  });

  mockCompleteAudit.mockRejectedValueOnce(
    new Error("DATABASE_CONNECTION_LOST")
  );

  mockGetAudit.mockResolvedValueOnce({
    id: 100,
    status: "pending"
  });

  mockMarkReconciliation.mockRejectedValueOnce(
    new Error("DATABASE_CONNECTION_LOST")
  );

  await expect(
    uploadAuthorizedPlayerPhoto({
      fpfPlayerId: playerId,
      photoSource: "FPF",
      buffer,
      performedBy: "Test Admin"
    })
  ).rejects.toThrow(
    "PLAYER_PHOTO_AUDIT_STATUS_UNCERTAIN"
  );

  expect(mockMarkReconciliation).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalled();
});
});