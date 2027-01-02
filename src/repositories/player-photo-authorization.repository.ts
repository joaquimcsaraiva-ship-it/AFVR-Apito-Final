import pool from "../config/database";

export interface CreatePlayerPhotoAuthorizationInput {
  fpfPlayerId: number;
  photoSource: string;
  photoSha256?: string | null;
  evidenceReference: string;

  authorizedBy: string;
  authorizationScope: string;
  authorizationExpiresAt?: Date | null;
}

export interface PlayerPhotoAuthorization {
  id: number;
  fpfPlayerId: number;
  photoSource: string;
  photoSha256: string | null;
  evidenceReference: string;
  authorizedBy: string;
  authorizationScope: string;
  authorizationExpiresAt: Date | null;
  status: "pending" | "approved" | "rejected" | "revoked";
  createdAt: Date;
}

export async function createPlayerPhotoAuthorization(
  input: CreatePlayerPhotoAuthorizationInput
): Promise<PlayerPhotoAuthorization> {
  if (
    !Number.isSafeInteger(input.fpfPlayerId) ||
    input.fpfPlayerId <= 0
  ) {
    throw new Error("INVALID_PLAYER_ID");
  }

  const requiredFields = [
    input.photoSource,
    input.evidenceReference,
    input.authorizedBy,
    input.authorizationScope
  ];

  if (
    requiredFields.some(
      value =>
        typeof value !== "string" ||
        !value.trim()
    )
  ) {
    throw new Error("INVALID_AUTHORIZATION_DATA");
  }

  if (
    input.photoSource.trim().length > 100 ||
    input.authorizedBy.trim().length > 180
  ) {
    throw new Error("INVALID_AUTHORIZATION_DATA");
  }
  if (
    input.photoSha256 != null &&
    (
      typeof input.photoSha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(input.photoSha256.trim())
    )
  ) {
    throw new Error("INVALID_PHOTO_SHA256");
  }
  const expiresAt =
    input.authorizationExpiresAt ?? null;

  if (
    expiresAt !== null &&
    (
      !(expiresAt instanceof Date) ||
      !Number.isFinite(expiresAt.getTime())
    )
  ) {
    throw new Error("INVALID_EXPIRATION_DATE");
  }

  const result = await pool.query(
    `
      INSERT INTO player_photo_authorizations (
        fpf_player_id,
        photo_source,
        photo_sha256,
        evidence_reference,
        authorized_by,
        authorization_scope,
        authorization_expires_at,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
      RETURNING
        id,
        fpf_player_id AS "fpfPlayerId",
        photo_source AS "photoSource",
        photo_sha256 AS "photoSha256",
        evidence_reference AS "evidenceReference",
        authorized_by AS "authorizedBy",
        authorization_scope AS "authorizationScope",
        authorization_expires_at AS "authorizationExpiresAt",
        status,
        created_at AS "createdAt"
    `,
    [
      input.fpfPlayerId,
      input.photoSource.trim(),
      input.photoSha256?.trim() ?? null,
      input.evidenceReference.trim(),
      input.authorizedBy.trim(),
      input.authorizationScope.trim(),
      expiresAt
    ]
  );

  const row = result.rows[0];

  return {
    id: Number(row.id),
    fpfPlayerId: Number(row.fpfPlayerId),
    photoSource: String(row.photoSource),
    photoSha256: row.photoSha256 ?? null,
    evidenceReference: String(row.evidenceReference),
    authorizedBy: String(row.authorizedBy),
    authorizationScope: String(row.authorizationScope),
    authorizationExpiresAt:
      row.authorizationExpiresAt ?? null,
    status: row.status,
    createdAt: row.createdAt
  };
}
export interface PlayerPhotoAuthorizationHistory {
  id: number;
  fpfPlayerId: number;
  photoSource: string;
  photoSha256: string | null;
  evidenceReference: string;
  authorizedBy: string;
  authorizationScope: string;
  authorizationExpiresAt: Date | null;
  status: "pending" | "approved" | "rejected" | "revoked";
  reviewedBy: string | null;
  reviewedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function listPlayerPhotoAuthorizations(
  fpfPlayerId: number
): Promise<PlayerPhotoAuthorizationHistory[]> {
  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0
  ) {
    throw new Error("INVALID_PLAYER_ID");
  }

  const result = await pool.query(
    `
      SELECT
        id,
        fpf_player_id AS "fpfPlayerId",
        photo_source AS "photoSource",
        photo_sha256 AS "photoSha256",
        evidence_reference AS "evidenceReference",
        authorized_by AS "authorizedBy",
        authorization_scope AS "authorizationScope",
        authorization_expires_at AS "authorizationExpiresAt",
        status,
        reviewed_by AS "reviewedBy",
        reviewed_at AS "reviewedAt",
        revoked_at AS "revokedAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM player_photo_authorizations
      WHERE fpf_player_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `,
    [fpfPlayerId]
  );

  return result.rows.map(row => ({
    id: Number(row.id),
    fpfPlayerId: Number(row.fpfPlayerId),
    photoSource: String(row.photoSource),
    photoSha256: row.photoSha256 ?? null,
    evidenceReference: String(row.evidenceReference),
    authorizedBy: String(row.authorizedBy),
    authorizationScope: String(row.authorizationScope),
    authorizationExpiresAt:
      row.authorizationExpiresAt ?? null,
    status: row.status,
    reviewedBy: row.reviewedBy ?? null,
    reviewedAt: row.reviewedAt ?? null,
    revokedAt: row.revokedAt ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }));
}
export async function hasValidPlayerPhotoAuthorization(
  fpfPlayerId: number
): Promise<boolean> {

  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0
  ) {
    return false;
  }

  const result = await pool.query(
    `
      SELECT EXISTS (
        SELECT 1
        FROM player_photo_authorizations
        WHERE fpf_player_id = $1
          AND status = 'approved'
          AND revoked_at IS NULL
          AND reviewed_at IS NOT NULL
          AND (
            authorization_expires_at IS NULL
            OR authorization_expires_at > NOW()
          )
      ) AS "hasAuthorization"
    `,
    [fpfPlayerId]
  );

  return result.rows[0]?.hasAuthorization === true;
}
export interface ReviewPlayerPhotoAuthorizationInput {
  authorizationId: number;
  decision: "approved" | "rejected";
  reviewedBy: string;
}
export async function reviewPlayerPhotoAuthorization(
  input: ReviewPlayerPhotoAuthorizationInput
): Promise<boolean> {
  if (
    !Number.isSafeInteger(input.authorizationId) ||
    input.authorizationId <= 0
  ) {
    throw new Error("INVALID_AUTHORIZATION_ID");
  }

  if (
    input.decision !== "approved" &&
    input.decision !== "rejected"
  ) {
    throw new Error("INVALID_AUTHORIZATION_DECISION");
  }

  if (
    typeof input.reviewedBy !== "string" ||
    !input.reviewedBy.trim() ||
    input.reviewedBy.trim().length > 180
  ) {
    throw new Error("INVALID_REVIEW_ACTOR");
  }

  const result = await pool.query(
    `
      UPDATE player_photo_authorizations
      SET
        status = $2,
        reviewed_by = $3,
        reviewed_at = NOW(),
        updated_at = NOW()
      WHERE id = $1
        AND status = 'pending'
        AND (
          $2 = 'rejected'
          OR (
            photo_sha256 IS NOT NULL
            AND evidence_reference IS NOT NULL
            AND authorization_scope IS NOT NULL
            AND (
              authorization_expires_at IS NULL
              OR authorization_expires_at > NOW()
            )
          )
        )
      RETURNING id
    `,
    [
      input.authorizationId,
      input.decision,
      input.reviewedBy.trim()
    ]
  );

  return (result.rowCount ?? 0) === 1;
}