import { fetchWebsiteContent }
  from "../services/club-fetch.service";

import {
  extractRegionalNewsCandidates,
  extractRegionalArticleBody,
  identifyClubsInRegionalNews
} from "../services/regional-news-parser.service";

import {
  syncRegionalNews
} from "../services/regional-news-sync.service";

import {
  startSyncRun,
  finishSyncRun,
  recordFinishedSyncRun
} from "../repositories/sync-run-history.repository";

import pool from "../config/database";

const isDryRun = () => !process.argv.includes("--execute");
const TEST_CLUB_NAMES = [
  "SC Mesão Frio",
  "SC Vila Real",
  "Gd Vilar Perdizes",
  "Juv. Pedras Salgadas Adrc"
];

export async function main(): Promise<void> {
  if (!isDryRun()) {
    console.log("REGIONAL_NEWS_SYNC_START");

    const run = await startSyncRun("regional-news");

    try {
      const useTestClubs =
        process.argv.includes("--test-clubs");

      const result = await syncRegionalNews(
        useTestClubs ? TEST_CLUB_NAMES : undefined
      );
      await finishSyncRun(
        run.id,
        "completed",
        0,
        0,
        0,
        JSON.stringify(result)
      );

      console.log("REGIONAL_NEWS_SYNC_FINISH", result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Erro desconhecido";

      await finishSyncRun(
        run.id,
        message === "Já existe uma sincronização regional em curso."
          ? "blocked"
          : "failed",
        0,
        0,
        message === "Já existe uma sincronização regional em curso."
          ? 0
          : 1,
        message
      );

      throw error;
    }

    return;
  }

  console.log("REGIONAL_NEWS: modo de simulação ativo.");
  console.log("Nenhuma notícia será guardada.");
  const sourceUrl =
    "https://www.avozdetrasosmontes.pt/categoria/desporto/futebol/";

  const html = await fetchWebsiteContent(sourceUrl);

  const articles = extractRegionalNewsCandidates(
    html,
    sourceUrl
  );

  console.log(
    `REGIONAL_NEWS: ${articles.length} notícias encontradas.`
  );
const clubNames = [
  "GD Chaves",
  "SC Vila Real",
  "CDC Montalegre",
  "FC Santa Marta",
  "Abambres SC",
  "Gd Vilar Perdizes",
  "Juv. Pedras Salgadas Adrc"
];
for (const article of articles.slice(0, 10)) {
  const articleHtml = await fetchWebsiteContent(
    article.articleUrl
  );

  const articleBody = extractRegionalArticleBody(
    articleHtml
  );
console.log(
  `[CONTEÚDO] ${article.title}: ${articleBody.length} caracteres`
);
  const matchedClubs = identifyClubsInRegionalNews(
    `${article.title} ${articleBody}`,
    clubNames
  );

  console.log(
    `[SIMULAÇÃO] ${article.title}`,
    matchedClubs
  );
}
}
if (require.main === module) {
  void main()
    .catch((error) => {
      console.error("REGIONAL_NEWS_SYNC_ERROR", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
