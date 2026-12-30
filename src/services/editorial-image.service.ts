import "dotenv/config";
import sharp from "sharp";
import { v2 as cloudinary } from "cloudinary";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

export async function uploadEditorialImage(
  buffer: Buffer
): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new Error("Imagem obrigatória.");
  }

  if (buffer.length > MAX_IMAGE_SIZE) {
    throw new Error("A imagem não pode exceder 5 MB.");
  }

  const metadata = await sharp(buffer).metadata();

  if (!["jpeg", "png", "webp"].includes(metadata.format || "")) {
    throw new Error("Formato de imagem não permitido.");
  }

  const optimized = await sharp(buffer)
    .rotate()
    .resize({
      width: 1600,
      withoutEnlargement: true
    })
    .webp({ quality: 82 })
    .toBuffer();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "afvr-apito-final/editorial",
        resource_type: "image",
        format: "webp"
      },
      (error, result) => {
if (error || !result?.secure_url) {
  console.error("CLOUDINARY_UPLOAD_FAILED", {
    message: error?.message,
    http_code: error?.http_code
  });

  reject(
    new Error("Não foi possível carregar a fotografia.")
  );
  return;
}
        resolve(result.secure_url);
      }
    );

    stream.end(optimized);
  });
}