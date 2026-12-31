import type { Request, Response } from "express";

import {
  listPublishedEditorialArticlesService,
  listPublishedEditorialArticlesByClubService,
  getPublishedEditorialArticleByIdService
} from "../services/editorial-news.service";

export async function getPublishedEditorialArticles(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const clubName =
      typeof req.query.clubName === "string"
        ? req.query.clubName.trim()
        : "";

    const articles = clubName
      ? await listPublishedEditorialArticlesByClubService(
          clubName,
          20
        )
      : await listPublishedEditorialArticlesService(20);

    res.json({
      total: articles.length,
      articles
    });
  } catch (error) {
    console.error(
      "PUBLIC_EDITORIAL_NEWS_ERROR",
      error
    );

    res.status(500).json({
      message: "Não foi possível consultar as notícias."
    });
  }
}
export async function getPublishedEditorialArticle(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({
      message: "Identificador da notícia inválido."
    });
    return;
  }

  try {
    const article =
      await getPublishedEditorialArticleByIdService(id);

    if (!article) {
      res.status(404).json({
        message: "Notícia não encontrada."
      });
      return;
    }

    res.json({ article });
  } catch (error) {
    console.error("PUBLIC_EDITORIAL_ARTICLE_ERROR", error);

    res.status(500).json({
      message: "Não foi possível consultar a notícia."
    });
  }
}