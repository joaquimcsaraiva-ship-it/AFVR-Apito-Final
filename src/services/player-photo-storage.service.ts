import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";

import {
  preparePlayerPhoto
} from "./player-photo.service";

const PLAYER_PHOTO_FOLDER =
  "afvr-apito-final/players/pending";

export interface StoredPlayerPhoto {
  fpfPlayerId: number;
  assetId: string;
  publicId: string;
  format: "webp";
  deliveryType: "authenticated";
}

export async function uploadProtectedPlayerPhoto(
  fpfPlayerId: number,
  buffer: Buffer,
  hasStoragePermission: boolean
): Promise<StoredPlayerPhoto> {

  if (hasStoragePermission !== true) {
    throw new Error("PLAYER_PHOTO_PERMISSION_REQUIRED");
  }

  const prepared = await preparePlayerPhoto(
    fpfPlayerId,
    buffer
  );

  const {
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET
  } = process.env;

  if (
    !CLOUDINARY_CLOUD_NAME ||
    !CLOUDINARY_API_KEY ||
    !CLOUDINARY_API_SECRET
  ) {
    throw new Error("CLOUDINARY_NOT_CONFIGURED");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
  });

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: PLAYER_PHOTO_FOLDER,
        resource_type: "image",
        type: "authenticated",
        format: "webp",
        overwrite: false
      },
      (error, result) => {
        if (
          error ||
          !result?.asset_id ||
          !result?.public_id ||
          result.type !== "authenticated"
        ) {
          reject(
            new Error("PLAYER_PHOTO_STORAGE_FAILED")
          );
          return;
        }

        resolve({
          fpfPlayerId,
          assetId: result.asset_id,
          publicId: result.public_id,
          format: "webp",
          deliveryType: "authenticated"
        });
      }
    );

    stream.on("error", () => {
      reject(
        new Error("PLAYER_PHOTO_STORAGE_FAILED")
      );
    });

    stream.end(prepared.buffer);
  });
}
export async function deleteProtectedPlayerPhoto(
  publicId: string
): Promise<boolean> {
  if (
    typeof publicId !== "string" ||
    !publicId.startsWith(
      `${PLAYER_PHOTO_FOLDER}/`
    ) ||
    publicId.includes("..")
  ) {
    throw new Error("INVALID_PLAYER_PHOTO_PUBLIC_ID");
  }

  const {
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET
  } = process.env;

  if (
    !CLOUDINARY_CLOUD_NAME ||
    !CLOUDINARY_API_KEY ||
    !CLOUDINARY_API_SECRET
  ) {
    throw new Error("CLOUDINARY_NOT_CONFIGURED");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
  });

  const result = await cloudinary.uploader.destroy(
    publicId,
    {
      resource_type: "image",
      type: "authenticated",
      invalidate: true
    }
  );

  return result.result === "ok";
}