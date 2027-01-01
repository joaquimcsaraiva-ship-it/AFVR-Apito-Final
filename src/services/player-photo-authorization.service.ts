import {
  listPlayerPhotoAuthorizations,
  type PlayerPhotoAuthorizationHistory
} from "../repositories/player-photo-authorization.repository";

export interface PlayerPhotoPermissionInput {
  fpfPlayerId: number;
  photoSource: string;
  requiredScope: string;
}

export interface PlayerPhotoPermissionResult {
  allowed: boolean;
  authorizationId: number | null;
  reason:
    | "AUTHORIZED"
    | "INVALID_INPUT"
    | "NO_VALID_AUTHORIZATION";
}

export async function checkPlayerPhotoPermission(
  input: PlayerPhotoPermissionInput
): Promise<PlayerPhotoPermissionResult> {

  const {
    fpfPlayerId,
    photoSource,
    requiredScope
  } = input;

  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0 ||
    typeof photoSource !== "string" ||
    !photoSource.trim() ||
    typeof requiredScope !== "string" ||
    !requiredScope.trim()
  ) {
    return {
      allowed: false,
      authorizationId: null,
      reason: "INVALID_INPUT"
    };
  }

  const authorizations =
    await listPlayerPhotoAuthorizations(fpfPlayerId);

  const now = Date.now();

  const validAuthorization = authorizations.find(
    (authorization: PlayerPhotoAuthorizationHistory) => {

      if (authorization.status !== "approved") {
        return false;
      }

      if (
        !authorization.reviewedAt ||
        authorization.revokedAt
      ) {
        return false;
      }

      if (
        authorization.authorizationExpiresAt &&
        new Date(
          authorization.authorizationExpiresAt
        ).getTime() <= now
      ) {
        return false;
      }

      if (
        authorization.photoSource.trim().toLowerCase() !==
        photoSource.trim().toLowerCase()
      ) {
        return false;
      }

      const scopes =
        authorization.authorizationScope
          .split(",")
          .map(scope => scope.trim().toLowerCase());

      if (
        !scopes.includes(
          requiredScope.trim().toLowerCase()
        )
      ) {
        return false;
      }

      return true;
    }
  );

  if (!validAuthorization) {
    return {
      allowed: false,
      authorizationId: null,
      reason: "NO_VALID_AUTHORIZATION"
    };
  }

  return {
    allowed: true,
    authorizationId: validAuthorization.id,
    reason: "AUTHORIZED"
  };
}