import type { Request, Response } from "express";

import {
  listClubNews
} from "../repositories/club-news.repository";

import {
  listRegionalNewsByClub
} from "../repositories/regional-news.repository";

import {
  listPublishedEditorialArticlesByClub
} from "../repositories/editorial-news.repository";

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
const [
  clubArticles,
  regionalArticles,
  editorialArticles
] = await Promise.all([
  listClubNews(clubName, 10),
  listRegionalNewsByClub(clubName, 10),
  listPublishedEditorialArticlesByClub(clubName, 10)
]);

const articles = [
  ...clubArticles.map((article) => ({
    ...article,
    sourceName: article.clubName,
    sourceType: "club" as const
  })),
...regionalArticles.map((article) => ({
  ...article,
  clubName,
  summary: article.summary ?? "",
  sourceType: "regional" as const
})),
...editorialArticles.map((article) => ({
  id: article.id,
  clubName,
  title: article.title,
  summary: article.summary ?? "",
  articleUrl: `/news/${encodeURIComponent(article.id)}`,
  publishedAt: article.publishedAt,
  sourceName: "AFVR Apito Final",
  sourceType: "editorial" as const,
  relevance: "primary" as const
}))
];
articles.sort((a, b) => {
  const priority = (article: typeof articles[number]) =>
    "relevance" in article && article.relevance === "primary"
      ? 0
      : 1;

  const priorityDifference = priority(a) - priority(b);

  if (priorityDifference !== 0) {
    return priorityDifference;
  }
  const dateA = a.publishedAt
    ? new Date(a.publishedAt).getTime()
    : 0;

  const dateB = b.publishedAt
    ? new Date(b.publishedAt).getTime()
    : 0;

  return dateB - dateA;
});
const seenUrls = new Set<string>();

const uniqueArticles = articles.filter((article) => {
  const url = article.articleUrl?.trim().toLowerCase();

  if (!url) {
    return true;
  }

  if (seenUrls.has(url)) {
    return false;
  }

  seenUrls.add(url);
  return true;
});

   res.json({
  clubName,
  total: uniqueArticles.length,
  articles: uniqueArticles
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