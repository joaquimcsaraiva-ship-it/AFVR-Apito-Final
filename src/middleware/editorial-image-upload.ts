import multer from "multer";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const editorialImageUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1
  },

  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(
        new Error("Formato de imagem não permitido.")
      );
      return;
    }

    callback(null, true);
  }
});