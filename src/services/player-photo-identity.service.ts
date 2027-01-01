import { createHash } from "crypto";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export interface PlayerPhotoIdentity {
  fpfPlayerId: number;
  sha256: string;
  size: number;
}

export function identifyPlayerPhoto(
  fpfPlayerId: number,
  buffer: Buffer
): PlayerPhotoIdentity {

  if (
    !Number.isSafeInteger(fpfPlayerId) ||
    fpfPlayerId <= 0
  ) {
    throw new Error("INVALID_PLAYER_ID");
  }

  if (
    !Buffer.isBuffer(buffer) ||
    buffer.length === 0
  ) {
    throw new Error("INVALID_PLAYER_PHOTO");
  }

  if (buffer.length > MAX_IMAGE_SIZE) {
    throw new Error("PLAYER_PHOTO_TOO_LARGE");
  }

  const sha256 = createHash("sha256")
    .update(buffer)
    .digest("hex");

  return {
    fpfPlayerId,
    sha256,
    size: buffer.length
  };
}