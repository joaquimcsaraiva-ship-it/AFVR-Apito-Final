import multer from "multer";
import type { Request, Response, NextFunction } from "express";

import { editorialImageUpload } from "../middleware/editorial-image-upload";
import { uploadEditorialImageController } from "../controllers/editorial-image.controller";
import { Router } from "express";

import {
  requireMainAdmin
} from "../middleware/require-main-admin";

import {
  createEditorialDraftController,
  listEditorialArticlesController,
  updateEditorialDraftController,
  publishEditorialArticleController,
  unpublishEditorialArticleController,
  deleteEditorialDraftController
} from "../controllers/editorial-news.controller";

const router = Router();

router.use(requireMainAdmin);

router.get(
  "/",
  listEditorialArticlesController
);

router.post(
  "/",
  createEditorialDraftController
);
router.put(
  "/:id",
  updateEditorialDraftController
);
router.post(
  "/:id/publish",
  publishEditorialArticleController
);

router.post(
  "/:id/unpublish",
  unpublishEditorialArticleController
);	
router.delete(
  "/:id",
  deleteEditorialDraftController
);

router.post(
  "/upload-image",
  (req: Request, res: Response, next: NextFunction) => {
    editorialImageUpload.single("image")(
      req,
      res,
      (error: unknown) => {
        if (!error) {
          next();
          return;
        }

        if (error instanceof multer.MulterError) {
          res.status(400).json({
            message: error.code === "LIMIT_FILE_SIZE"
              ? "A fotografia não pode exceder 5 MB."
              : "Pedido de carregamento inválido."
          });
          return;
        }

        res.status(400).json({
          message: error instanceof Error
            ? error.message
            : "Não foi possível receber a fotografia."
        });
      }
    );
  },
  uploadEditorialImageController
);

export default router;