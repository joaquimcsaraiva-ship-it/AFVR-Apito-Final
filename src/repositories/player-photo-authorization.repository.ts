import pool from "../config/database";

export interface CreatePlayerPhotoAuthorizationInput {
  fpfPlayerId: number;
  photoSource: string;
  evidenceReference: string;
  authorizedBy: string;
  authorizationScope: string;
  authorizationExpiresAt?: Date | null;
}

export interface PlayerPhotoAuthorization {
  id: number;
  fpfPlayerId: number;
  photoSource: string;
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
        evidence_reference,
        authorized_by,
        authorization_scope,
        authorization_expires_at,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'pending')
      RETURNING
        id,
        fpf_player_id AS "fpfPlayerId",
        photo_source AS "photoSource",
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
    evidenceReference: String(row.evidenceReference),
    authorizedBy: String(row.authorizedBy),
    authorizationScope: String(row.authorizationScope),
    authorizationExpiresAt:
      row.authorizationExpiresAt ?? null,
    status: row.status,
    createdAt: row.createdAt
  };
}