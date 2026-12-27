import { fetchWebsiteContent }
  from "../services/club-fetch.service";

import {
  extractRegionalNewsCandidates,
  extractRegionalArticleBody,
  identifyClubsInRegionalNews
} from "../services/regional-news-parser.service";

const DRY_RUN = true;

async function main(): Promise<void> {
  if (!DRY_RUN) {
    throw new Error("Execução real ainda não autorizada.");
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
void main().catch((error) => {
  console.error("REGIONAL_NEWS_SIMULATION_ERROR", error);
  process.exitCode = 1;
});
