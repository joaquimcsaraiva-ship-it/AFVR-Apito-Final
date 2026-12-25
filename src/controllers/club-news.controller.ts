import type { Request, Response } from "express";

import {
  listClubNews
} from "../repositories/club-news.repository";

export async function getClubNews(
  req: Request,
  res: Response
): Promise<void> {
  const clubName =
    typeof req.query.clubName === "string"
      ? req.query.clubName.trim()
      : "";

  if (!clubName || clubName.length > 180) {
    res.status(400).json({
      message: "Indique um nome de clube válido."
    });
    return;
  }

  try {
    const articles = await listClubNews(
      clubName,
      10
    );

    res.json({
      clubName,
      total: articles.length,
      articles
    });
  } catch (error) {
    console.error(
      "CLUB_NEWS_ERROR",
      error
    );

    res.status(500).json({
      message:
        "Não foi possível consultar as notícias do clube."
    });
  }
}