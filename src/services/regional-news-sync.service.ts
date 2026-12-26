import { fetchWebsiteContent }
  from "./club-fetch.service";

import {
  extractRegionalNewsCandidates,
  identifyClubsInRegionalNews
} from "./regional-news-parser.service";

import {
  listActiveRegionalNewsSources,
  saveRegionalNewsArticle,
  associateRegionalNewsWithClub
} from "../repositories/regional-news.repository";

export async function syncRegionalNews(
  clubNames: string[]
): Promise<{
  sourcesProcessed: number;
  articlesSaved: number;
  associationsSaved: number;
}> {
  const sources = await listActiveRegionalNewsSources();

  let articlesSaved = 0;
  let associationsSaved = 0;
  for (const source of sources) {
    try {
      const html = await fetchWebsiteContent(
        source.websiteUrl
      );

      const articles = extractRegionalNewsCandidates(
        html,
        source.websiteUrl
      );
for (const article of articles) {
  const matchedClubs = identifyClubsInRegionalNews(
    article.title,
    clubNames
  );

  if (matchedClubs.length === 0) {
    continue;
  }
const articleId = await saveRegionalNewsArticle(
  source.id,
  article.title,
  article.articleUrl,
  null,
  "futebol",
  article.publishedAt
);

articlesSaved++;

for (const clubName of matchedClubs) {
  await associateRegionalNewsWithClub(
    articleId,
    clubName
  );

  associationsSaved++;
}
  console.log(
    `REGIONAL_NEWS_MATCH: ${article.title}`,
    matchedClubs
  );
}
      console.log(
        `REGIONAL_NEWS_SOURCE: ${source.name}, artigos encontrados: ${articles.length}`
      );
    } catch (error) {
      console.error(
        `REGIONAL_NEWS_SOURCE_ERROR: ${source.name}`,
        error
      );
    }
  }
  return {
    sourcesProcessed: sources.length,
    articlesSaved,
    associationsSaved
  };
}