import { Router } from "express";

import {
  getPublishedEditorialArticles,
  getPublishedEditorialArticle
} from "../controllers/public-editorial-news.controller";

const router = Router();

router.get(
  "/",
  getPublishedEditorialArticles
);
router.get(
  "/:id",
  getPublishedEditorialArticle
);
export default router;