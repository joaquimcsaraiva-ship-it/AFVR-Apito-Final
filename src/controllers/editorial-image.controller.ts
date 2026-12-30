import type { Request, Response } from "express";
import { uploadEditorialImage } from "../services/editorial-image.service";

export async function uploadEditorialImageController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.file) {
    res.status(400).json({
      message: "Nenhuma fotografia foi enviada."
    });
    return;
  }

  try {
    const imageUrl = await uploadEditorialImage(
      req.file.buffer
    );

    res.json({
      imageUrl,
      message: "Fotografia carregada com sucesso."
    });
  } catch (error) {
    console.error("EDITORIAL_IMAGE_UPLOAD_ERROR", error);

    res.status(400).json({
      message: error instanceof Error
        ? error.message
        : "Não foi possível carregar a fotografia."
    });
  }
}