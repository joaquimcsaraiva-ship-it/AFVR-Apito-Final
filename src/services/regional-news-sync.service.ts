import { fetchWebsiteContent }
  from "./club-fetch.service";

import {
  extractRegionalNewsCandidates,
  extractRegionalArticleBody,
  identifyClubsInRegionalNews,
  classifyRegionalClubRelevance
} from "./regional-news-parser.service";

import {
  listActiveRegionalNewsSources,
  saveRegionalNewsArticle,
  associateRegionalNewsWithClub
} from "../repositories/regional-news.repository";

import {
  listDistinctTeamNames
} from "../repositories/result.repository";

import {
  tryAcquireRegionalNewsSyncLock
} from "../repositories/regional-news-sync-lock.repository";
export async function syncRegionalNews(
  clubNames?: string[]
): Promise<{
  sourcesProcessed: number;
  articlesSaved: number;
  associationsSaved: number;
}> {
  const lock = await tryAcquireRegionalNewsSyncLock();

  if (!lock) {
    throw new Error(
      "Já existe uma sincronização regional em curso."
    );
  }

  try {
const availableClubNames =
  clubNames ?? await listDistinctTeamNames();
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
for (const article of articles.slice(0, 10)) {
const articleHtml = await fetchWebsiteContent(
  article.articleUrl
);

const articleBody = extractRegionalArticleBody(
  articleHtml
);

const matchedClubs = identifyClubsInRegionalNews(
  `${article.title} ${articleBody}`,
  availableClubNames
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
const relevance = classifyRegionalClubRelevance(
  article.title,
  articleBody,
  clubName
);

  await associateRegionalNewsWithClub(
    articleId,
    clubName,
    relevance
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
  } finally {
    await lock.release();
  }
}