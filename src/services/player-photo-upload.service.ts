import {
  identifyPlayerPhoto
} from "./player-photo-identity.service";

import {
  uploadProtectedPlayerPhoto,
  deleteProtectedPlayerPhoto
} from "./player-photo-storage.service";


import {
  listPlayerPhotoAuthorizations
} from "../repositories/player-photo-authorization.repository";

import {
  createPlayerPhotoUploadAudit,
  completePlayerPhotoUploadAudit,
  markPlayerPhotoReconciliation,
  getPlayerPhotoUploadAuditById
} from "../repositories/player-photo-upload-audit.repository";

export interface PlayerPhotoUploadInput {
  fpfPlayerId: number;
  photoSource: string;
  buffer: Buffer;
  performedBy?: string;
}
async function checkPlayerPhotoAuditStatus(
  auditId: number
): Promise<"completed" | "pending" | "other" | "unknown"> {
  try {
    const audit = await getPlayerPhotoUploadAuditById(
      auditId
    );

    if (!audit) {
      console.error(
        "PLAYER_PHOTO_AUDIT_NOT_FOUND",
        auditId
      );
      return "unknown";
    }

    if (audit.status === "completed") {
      return "completed";
    }

    if (audit.status === "pending") {
      return "pending";
    }

    return "other";
  } catch (error) {
    console.error(
      "PLAYER_PHOTO_AUDIT_STATUS_CHECK_FAILED",
      auditId,
      error
    );

    return "unknown";
  }
}
export async function uploadAuthorizedPlayerPhoto(
  input: PlayerPhotoUploadInput
) {
  const {
  fpfPlayerId,
  photoSource,
  buffer,
  performedBy
} = input;

if (
  typeof performedBy !== "string" ||
  !performedBy.trim() ||
  performedBy.trim().length > 180
) {
  throw new Error("INVALID_UPLOAD_ACTOR");
}

  const identity = identifyPlayerPhoto(
    fpfPlayerId,
    buffer
  );

  if (
    typeof photoSource !== "string" ||
    !photoSource.trim()
  ) {
    throw new Error("INVALID_PHOTO_SOURCE");
  }

  const authorizations =
    await listPlayerPhotoAuthorizations(fpfPlayerId);

  const now = Date.now();

  const authorization = authorizations.find(item => {
    if (
      item.status !== "approved" ||
      !item.reviewedAt ||
      item.revokedAt
    ) {
      return false;
    }

    if (
      item.photoSha256 !== identity.sha256
    ) {
      return false;
    }

    if (
      item.photoSource.trim().toLowerCase() !==
      photoSource.trim().toLowerCase()
    ) {
      return false;
    }

    if (
      item.authorizationExpiresAt &&
      new Date(item.authorizationExpiresAt).getTime() <= now
    ) {
      return false;
    }

    const scopes = item.authorizationScope
      .split(",")
      .map(scope => scope.trim().toLowerCase());

    return scopes.includes("armazenamento");
  });

  if (!authorization) {
    throw new Error(
      "PLAYER_PHOTO_AUTHORIZATION_REQUIRED"
    );
  }
  const audit = await createPlayerPhotoUploadAudit({
    fpfPlayerId,
    photoSha256: identity.sha256,
    authorizationId: authorization.id,
    photoSource: photoSource.trim(),
    status: "pending",
    performedBy: performedBy!.trim()
  });
  let stored: Awaited<
    ReturnType<typeof uploadProtectedPlayerPhoto>
  >;

  try {
    stored = await uploadProtectedPlayerPhoto(
      fpfPlayerId,
      buffer,
      true
    );
  } catch (error) {
    try {
      const markedFailed =
        await completePlayerPhotoUploadAudit({
          auditId: audit.id,
          status: "failed",
          errorCode: "CLOUDINARY_UPLOAD_FAILED"
        });

      if (!markedFailed) {
        console.error(
          "PLAYER_PHOTO_AUDIT_NOT_UPDATED",
          audit.id
        );
      }
    } catch (auditError) {
      console.error(
        "PLAYER_PHOTO_AUDIT_FAILURE",
        audit.id,
        auditError
      );
    }

    throw error;
  }
  let auditCompleted = false;

  try {
    auditCompleted =
      await completePlayerPhotoUploadAudit({
        auditId: audit.id,
        status: "completed",
        cloudinaryAssetId: stored.assetId,
        cloudinaryPublicId: stored.publicId
      });
  } catch (auditError) {
    console.error(
      "PLAYER_PHOTO_AUDIT_COMPLETION_ERROR",
      audit.id,
      stored.assetId,
      stored.publicId,
      auditError
    );

    const currentStatus =
      await checkPlayerPhotoAuditStatus(audit.id);

    console.error(
      "PLAYER_PHOTO_AUDIT_STATUS_AFTER_ERROR",
      audit.id,
      currentStatus,
      stored.assetId,
      stored.publicId
    );
    if (currentStatus === "pending") {
      try {
        const marked =
          await markPlayerPhotoReconciliation({
            auditId: audit.id,
            cloudinaryAssetId: stored.assetId,
            cloudinaryPublicId: stored.publicId,
            errorCode: "AUDIT_COMPLETION_FAILED"
          });

        if (!marked) {
          console.error(
            "PLAYER_PHOTO_RECONCILIATION_NOT_MARKED",
            audit.id,
            stored.assetId,
            stored.publicId
          );
        }
      } catch (reconciliationError) {
        console.error(
          "PLAYER_PHOTO_RECONCILIATION_FAILED",
          audit.id,
          stored.assetId,
          stored.publicId,
          reconciliationError
        );
      }
    }
    throw new Error(
      "PLAYER_PHOTO_AUDIT_STATUS_UNCERTAIN"
    );
  }

  if (!auditCompleted) {
    console.error(
      "PLAYER_PHOTO_AUDIT_COMPLETION_NOT_CONFIRMED",
      audit.id,
      stored.assetId,
      stored.publicId
    );

    throw new Error(
      "PLAYER_PHOTO_AUDIT_COMPLETION_FAILED"
    );
  }
  return {
    ...stored,
    sha256: identity.sha256,
    authorizationId: authorization.id,
    photoSource: photoSource.trim()
  };
}