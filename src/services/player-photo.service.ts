import sharp from "sharp";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_FORMATS = [
  "jpeg",
  "png",
  "webp"
];

export interface PreparedPlayerPhoto {
  fpfPlayerId: number;
  buffer: Buffer;
  format: "webp";
  mimeType: "image/webp";
  size: number;
}

export async function preparePlayerPhoto(
  fpfPlayerId: number,
  buffer: Buffer
): Promise<PreparedPlayerPhoto> {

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

  const metadata = await sharp(buffer, {
    limitInputPixels: 25_000_000
  }).metadata();

  if (
    !ALLOWED_FORMATS.includes(
      metadata.format || ""
    )
  ) {
    throw new Error("INVALID_PLAYER_PHOTO_FORMAT");
  }

  const optimized = await sharp(buffer, {
    limitInputPixels: 25_000_000
  })
    .rotate()
    .resize({
      width: 800,
      height: 800,
      fit: "inside",
      withoutEnlargement: true
    })
    .webp({
      quality: 82
    })
    .toBuffer();

  return {
    fpfPlayerId,
    buffer: optimized,
    format: "webp",
    mimeType: "image/webp",
    size: optimized.length
  };
}