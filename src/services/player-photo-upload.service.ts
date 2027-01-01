import {
  identifyPlayerPhoto
} from "./player-photo-identity.service";

import {
  uploadProtectedPlayerPhoto
} from "./player-photo-storage.service";

import {
  listPlayerPhotoAuthorizations
} from "../repositories/player-photo-authorization.repository";

export interface PlayerPhotoUploadInput {
  fpfPlayerId: number;
  photoSource: string;
  buffer: Buffer;
}

export async function uploadAuthorizedPlayerPhoto(
  input: PlayerPhotoUploadInput
) {
  const { fpfPlayerId, photoSource, buffer } = input;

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

  const stored = await uploadProtectedPlayerPhoto(
    fpfPlayerId,
    buffer,
    true
  );

  return {
    ...stored,
    sha256: identity.sha256,
    authorizationId: authorization.id,
    photoSource: photoSource.trim()
  };
}