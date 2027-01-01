import pool from "../../src/config/database";

import {
  createPlayerPhotoUploadAudit,
  completePlayerPhotoUploadAudit,
  markPlayerPhotoReconciliation,
  getPlayerPhotoUploadAuditById
} from "../../src/repositories/player-photo-upload-audit.repository";

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: jest.fn()
  }
}));

const mockQuery = pool.query as jest.Mock;

describe("Player Photo Upload Audit Repository", () => {

  const validInput = {
    fpfPlayerId: 4534238,
    photoSha256: "a".repeat(64),
    authorizationId: 10,
    photoSource: "FPF",
    cloudinaryAssetId: "test-asset",
    cloudinaryPublicId: "test-public-id",
    status: "completed" as const,
    performedBy: "Test Admin"
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("regista carregamento concluido", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: 1,
        ...validInput,
        errorCode: null,
        createdAt: new Date()
      }]
    });

    const result =
      await createPlayerPhotoUploadAudit(validInput);

    expect(result.status).toBe("completed");
    expect(result.authorizationId).toBe(10);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "INSERT INTO player_photo_upload_audit"
      ),
      expect.any(Array)
    );
  });

  it("rejeita identificador FPF invalido", async () => {
    await expect(
      createPlayerPhotoUploadAudit({
        ...validInput,
        fpfPlayerId: 0
      })
    ).rejects.toThrow("INVALID_PLAYER_ID");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("rejeita SHA-256 invalido", async () => {
    await expect(
      createPlayerPhotoUploadAudit({
        ...validInput,
        photoSha256: "invalid"
      })
    ).rejects.toThrow("INVALID_PHOTO_SHA256");
  });

  it("rejeita estado invalido", async () => {
    await expect(
      createPlayerPhotoUploadAudit({
        ...validInput,
        status: "unknown" as never
      })
    ).rejects.toThrow("INVALID_UPLOAD_STATUS");
  });

  it("rejeita carregamento concluido incompleto", async () => {
    await expect(
      createPlayerPhotoUploadAudit({
        ...validInput,
        cloudinaryAssetId: null
      })
    ).rejects.toThrow("INCOMPLETE_UPLOAD_AUDIT");
  });

  it("permite registo rejeitado sem Cloudinary", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: 2,
        ...validInput,
        status: "rejected",
        cloudinaryAssetId: null,
        cloudinaryPublicId: null,
        authorizationId: null,
        errorCode: "AUTHORIZATION_REQUIRED",
        createdAt: new Date()
      }]
    });

    const result = await createPlayerPhotoUploadAudit({
      ...validInput,
      status: "rejected",
      authorizationId: null,
      cloudinaryAssetId: null,
      cloudinaryPublicId: null,
      errorCode: "AUTHORIZATION_REQUIRED"
    });

    expect(result.status).toBe("rejected");
    expect(result.errorCode).toBe(
      "AUTHORIZATION_REQUIRED"
    );
  });
  it("permite registo pendente sem Cloudinary", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: 3,
        ...validInput,
        status: "pending",
        authorizationId: 10,
        cloudinaryAssetId: null,
        cloudinaryPublicId: null,
        errorCode: null,
        createdAt: new Date()
      }]
    });

    const result = await createPlayerPhotoUploadAudit({
      ...validInput,
      status: "pending",
      cloudinaryAssetId: null,
      cloudinaryPublicId: null
    });

    expect(result.status).toBe("pending");
    expect(result.cloudinaryAssetId).toBeNull();
    expect(result.cloudinaryPublicId).toBeNull();
  });
  it("conclui uma auditoria pendente", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [{ id: 10 }]
    });

    const result = await completePlayerPhotoUploadAudit({
      auditId: 10,
      status: "completed",
      cloudinaryAssetId: "test-asset",
      cloudinaryPublicId: "test-public-id"
    });

    expect(result).toBe(true);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "AND status = 'pending'"
      ),
      [
        10,
        "completed",
        "test-asset",
        "test-public-id",
        null
      ]
    );
  });
  it("regista falha numa auditoria pendente", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: [{ id: 11 }]
    });

    const result = await completePlayerPhotoUploadAudit({
      auditId: 11,
      status: "failed",
      errorCode: "CLOUDINARY_UPLOAD_FAILED"
    });

    expect(result).toBe(true);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "AND status = 'pending'"
      ),
      [
        11,
        "failed",
        null,
        null,
        "CLOUDINARY_UPLOAD_FAILED"
      ]
    );
  });
  it("nao altera auditoria que ja nao esta pendente", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 0,
      rows: []
    });

    const result = await completePlayerPhotoUploadAudit({
      auditId: 12,
      status: "completed",
      cloudinaryAssetId: "test-asset",
      cloudinaryPublicId: "test-public-id"
    });

    expect(result).toBe(false);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "AND status = 'pending'"
      ),
      expect.any(Array)
    );
  });
it("marca auditoria pendente para reconciliacao", async () => {
  mockQuery.mockResolvedValueOnce({
    rowCount: 1,
    rows: [{ id: 123 }]
  });

  const result = await markPlayerPhotoReconciliation({
    auditId: 123,
    cloudinaryAssetId: "asset-123",
    cloudinaryPublicId:
      "afvr-apito-final/players/pending/foto-123",
    errorCode: "AUDIT_COMPLETION_FAILED"
  });

  expect(result).toBe(true);

  expect(mockQuery).toHaveBeenCalledWith(
    expect.stringContaining(
      "status = 'reconciliation_required'"
    ),
    [
      123,
      "asset-123",
      "afvr-apito-final/players/pending/foto-123",
      "AUDIT_COMPLETION_FAILED"
    ]
  );
});
it("rejeita dados invalidos de reconciliacao", async () => {
  await expect(
    markPlayerPhotoReconciliation({
      auditId: 0,
      cloudinaryAssetId: "asset-123",
      cloudinaryPublicId: "foto-123",
      errorCode: "AUDIT_COMPLETION_FAILED"
    })
  ).rejects.toThrow("INVALID_UPLOAD_AUDIT_ID");

  await expect(
    markPlayerPhotoReconciliation({
      auditId: 123,
      cloudinaryAssetId: "",
      cloudinaryPublicId: "foto-123",
      errorCode: "AUDIT_COMPLETION_FAILED"
    })
  ).rejects.toThrow("INVALID_RECONCILIATION_DATA");

  expect(mockQuery).not.toHaveBeenCalled();
});
it("nao altera auditoria concluida durante reconciliacao", async () => {
  mockQuery.mockResolvedValueOnce({
    rowCount: 0,
    rows: []
  });

  const result = await markPlayerPhotoReconciliation({
    auditId: 123,
    cloudinaryAssetId: "asset-123",
    cloudinaryPublicId:
      "afvr-apito-final/players/pending/foto-123",
    errorCode: "AUDIT_COMPLETION_FAILED"
  });

  expect(result).toBe(false);

  expect(mockQuery).toHaveBeenCalledWith(
    expect.stringContaining(
      "AND status = 'pending'"
    ),
    expect.any(Array)
  );
});
it("consulta auditoria existente por ID", async () => {
  const createdAt = new Date("2027-01-01T10:00:00Z");
  const updatedAt = new Date("2027-01-01T10:05:00Z");

  mockQuery.mockResolvedValueOnce({
    rows: [{
      id: 123,
      fpfPlayerId: 4534238,
      photoSha256: "a".repeat(64),
      authorizationId: 10,
      photoSource: "FPF",
      cloudinaryAssetId: "asset-123",
      cloudinaryPublicId:
        "afvr-apito-final/players/pending/foto-123",
      status: "reconciliation_required",
      performedBy: "Test Admin",
      errorCode: "AUDIT_COMPLETION_FAILED",
      createdAt,
      updatedAt
    }]
  });

  const result = await getPlayerPhotoUploadAuditById(123);

  expect(result).toEqual({
    id: 123,
    fpfPlayerId: 4534238,
    photoSha256: "a".repeat(64),
    authorizationId: 10,
    photoSource: "FPF",
    cloudinaryAssetId: "asset-123",
    cloudinaryPublicId:
      "afvr-apito-final/players/pending/foto-123",
    status: "reconciliation_required",
    performedBy: "Test Admin",
    errorCode: "AUDIT_COMPLETION_FAILED",
    createdAt,
    updatedAt
  });

  expect(mockQuery).toHaveBeenCalledWith(
    expect.stringContaining(
      "FROM player_photo_upload_audit"
    ),
    [123]
  );
});
it("devolve null quando auditoria nao existe", async () => {
  mockQuery.mockResolvedValueOnce({
    rows: []
  });

  const result = await getPlayerPhotoUploadAuditById(999);

  expect(result).toBeNull();

  expect(mockQuery).toHaveBeenCalledWith(
    expect.stringContaining(
      "FROM player_photo_upload_audit"
    ),
    [999]
  );
});
it("rejeita identificador invalido na consulta de auditoria", async () => {
  await expect(
    getPlayerPhotoUploadAuditById(0)
  ).rejects.toThrow("INVALID_UPLOAD_AUDIT_ID");

  await expect(
    getPlayerPhotoUploadAuditById(-1)
  ).rejects.toThrow("INVALID_UPLOAD_AUDIT_ID");

  await expect(
    getPlayerPhotoUploadAuditById(1.5)
  ).rejects.toThrow("INVALID_UPLOAD_AUDIT_ID");

  expect(mockQuery).not.toHaveBeenCalled();
});
});