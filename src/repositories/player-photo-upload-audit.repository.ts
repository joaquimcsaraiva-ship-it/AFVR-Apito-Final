import pool from "../config/database";

export type PlayerPhotoUploadStatus =
  | "pending"
  | "completed"
  | "failed"
  | "rejected"
  | "reconciliation_required";

export interface CreatePlayerPhotoUploadAuditInput {
  fpfPlayerId: number;
  photoSha256: string;
  authorizationId?: number | null;
  photoSource: string;
  cloudinaryAssetId?: string | null;
  cloudinaryPublicId?: string | null;
  status: PlayerPhotoUploadStatus;
  performedBy: string;
  errorCode?: string | null;
}

export interface PlayerPhotoUploadAudit {
  id: number;
  fpfPlayerId: number;
  photoSha256: string;
  authorizationId: number | null;
  photoSource: string;
  cloudinaryAssetId: string | null;
  cloudinaryPublicId: string | null;
  status: PlayerPhotoUploadStatus;
  performedBy: string;
  errorCode: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function createPlayerPhotoUploadAudit(
  input: CreatePlayerPhotoUploadAuditInput
): Promise<PlayerPhotoUploadAudit> {

  if (
    !Number.isSafeInteger(input.fpfPlayerId) ||
    input.fpfPlayerId <= 0
  ) {
    throw new Error("INVALID_PLAYER_ID");
  }

  if (
    !/^[a-f0-9]{64}$/.test(input.photoSha256)
  ) {
    throw new Error("INVALID_PHOTO_SHA256");
  }

if (
  ![
    "pending",
    "completed",
    "failed",
    "rejected",
    "reconciliation_required"
  ].includes(input.status)
) {
  throw new Error("INVALID_UPLOAD_STATUS");
}

  if (
    typeof input.photoSource !== "string" ||
    !input.photoSource.trim() ||
    typeof input.performedBy !== "string" ||
    !input.performedBy.trim()
  ) {
    throw new Error("INVALID_UPLOAD_AUDIT_DATA");
  }

  if (
    input.status === "completed" &&
    (
      !input.authorizationId ||
      !input.cloudinaryAssetId ||
      !input.cloudinaryPublicId
    )
  ) {
    throw new Error("INCOMPLETE_UPLOAD_AUDIT");
  }

  const result = await pool.query(
    `
      INSERT INTO player_photo_upload_audit (
        fpf_player_id,
        photo_sha256,
        authorization_id,
        photo_source,
        cloudinary_asset_id,
        cloudinary_public_id,
        status,
        performed_by,
        error_code
      )
      VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9
      )
      RETURNING
        id,
        fpf_player_id AS "fpfPlayerId",
        photo_sha256 AS "photoSha256",
        authorization_id AS "authorizationId",
        photo_source AS "photoSource",
        cloudinary_asset_id AS "cloudinaryAssetId",
        cloudinary_public_id AS "cloudinaryPublicId",
        status,
        performed_by AS "performedBy",
        error_code AS "errorCode",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `,
    [
      input.fpfPlayerId,
      input.photoSha256,
      input.authorizationId ?? null,
      input.photoSource.trim(),
      input.cloudinaryAssetId ?? null,
      input.cloudinaryPublicId ?? null,
      input.status,
      input.performedBy.trim(),
      input.errorCode ?? null
    ]
  );

  const row = result.rows[0];

  return {
    id: Number(row.id),
    fpfPlayerId: Number(row.fpfPlayerId),
    photoSha256: String(row.photoSha256),
    authorizationId:
      row.authorizationId == null
        ? null
        : Number(row.authorizationId),
    photoSource: String(row.photoSource),
    cloudinaryAssetId:
      row.cloudinaryAssetId ?? null,
    cloudinaryPublicId:
      row.cloudinaryPublicId ?? null,
    status: row.status,
    performedBy: String(row.performedBy),
    errorCode: row.errorCode ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
export interface CompletePlayerPhotoUploadAuditInput {
  auditId: number;
  status: "completed" | "failed";
  cloudinaryAssetId?: string | null;
  cloudinaryPublicId?: string | null;
  errorCode?: string | null;
}

export async function completePlayerPhotoUploadAudit(
  input: CompletePlayerPhotoUploadAuditInput
): Promise<boolean> {

  if (
    !Number.isSafeInteger(input.auditId) ||
    input.auditId <= 0
  ) {
    throw new Error("INVALID_UPLOAD_AUDIT_ID");
  }

  if (
    input.status !== "completed" &&
    input.status !== "failed"
  ) {
    throw new Error("INVALID_UPLOAD_STATUS");
  }

  if (
    input.status === "completed" &&
    (
      !input.cloudinaryAssetId ||
      !input.cloudinaryPublicId
    )
  ) {
    throw new Error("INCOMPLETE_UPLOAD_AUDIT");
  }

  const result = await pool.query(
    `
      UPDATE player_photo_upload_audit
       SET
        status = $2,
        cloudinary_asset_id = $3,
        cloudinary_public_id = $4,
        error_code = $5,
        updated_at = NOW()
      WHERE id = $1
        AND status = 'pending'
      RETURNING id
    `,
    [
      input.auditId,
      input.status,
      input.cloudinaryAssetId ?? null,
      input.cloudinaryPublicId ?? null,
      input.errorCode ?? null
    ]
  );

  return (result.rowCount ?? 0) === 1;
}
export interface MarkPlayerPhotoReconciliationInput {
  auditId: number;
  cloudinaryAssetId: string;
  cloudinaryPublicId: string;
  errorCode: string;
}
export async function markPlayerPhotoReconciliation(
  input: MarkPlayerPhotoReconciliationInput
): Promise<boolean> {
  if (
    !Number.isSafeInteger(input.auditId) ||
    input.auditId <= 0
  ) {
    throw new Error("INVALID_UPLOAD_AUDIT_ID");
  }

  if (
    !input.cloudinaryAssetId?.trim() ||
    !input.cloudinaryPublicId?.trim() ||
    !input.errorCode?.trim()
  ) {
    throw new Error("INVALID_RECONCILIATION_DATA");
  }

  const result = await pool.query(
    `
      UPDATE player_photo_upload_audit
      SET
        status = 'reconciliation_required',
        cloudinary_asset_id = $2,
        cloudinary_public_id = $3,
        error_code = $4,
        updated_at = NOW()
      WHERE id = $1
        AND status = 'pending'
      RETURNING id
    `,
    [
      input.auditId,
      input.cloudinaryAssetId.trim(),
      input.cloudinaryPublicId.trim(),
      input.errorCode.trim()
    ]
  );

  return (result.rowCount ?? 0) === 1;
}
export async function getPlayerPhotoUploadAuditById(
  auditId: number
): Promise<PlayerPhotoUploadAudit | null> {
  if (
    !Number.isSafeInteger(auditId) ||
    auditId <= 0
  ) {
    throw new Error("INVALID_UPLOAD_AUDIT_ID");
  }

  const result = await pool.query(
    `
      SELECT
        id,
        fpf_player_id AS "fpfPlayerId",
        photo_sha256 AS "photoSha256",
        authorization_id AS "authorizationId",
        photo_source AS "photoSource",
        cloudinary_asset_id AS "cloudinaryAssetId",
        cloudinary_public_id AS "cloudinaryPublicId",
        status,
        performed_by AS "performedBy",
        error_code AS "errorCode",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM player_photo_upload_audit
      WHERE id = $1
      LIMIT 1
    `,
    [auditId]
  );

  if (!result.rows.length) {
    return null;
  }

  const row = result.rows[0];

  return {
    id: Number(row.id),
    fpfPlayerId: Number(row.fpfPlayerId),
    photoSha256: String(row.photoSha256),
    authorizationId:
      row.authorizationId == null
        ? null
        : Number(row.authorizationId),
    photoSource: String(row.photoSource),
    cloudinaryAssetId:
      row.cloudinaryAssetId ?? null,
    cloudinaryPublicId:
      row.cloudinaryPublicId ?? null,
    status: row.status,
    performedBy: String(row.performedBy),
    errorCode: row.errorCode ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}