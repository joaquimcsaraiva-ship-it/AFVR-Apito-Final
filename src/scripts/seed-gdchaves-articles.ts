import {
  classifyArticle
} from "../services/article-classifier.service";

import {
  fetchWebsiteContent
} from "../services/club-fetch.service";

import {
  extractMatchCandidates
} from "../services/club-parser.service";

import {
  saveClubArticle
} from "../repositories/club-article.repository";
import {
  listClubSources
} from "../repositories/club-source.repository";
async function run() {
  const clubSources = await listClubSources();

  const matchingClubs = clubSources.filter((club) => {
    try {
      const hostname = new URL(club.websiteUrl)
        .hostname.toLowerCase()
        .replace(/^www\./, "");

      return (
        club.active &&
        club.clubName.trim().toLowerCase() === "gd chaves" &&
        hostname === "gdchaves.pt"
      );
    } catch {
      return false;
    }
  });

  if (matchingClubs.length !== 1) {
    throw new Error(
      "GD_CHAVES_SOURCE_INVALID: fonte oficial não identificada de forma única."
    );
  }

  const clubSourceId = matchingClubs[0].id;

  const html =
    await fetchWebsiteContent(
  "https://gdchaves.pt"
);

  const articles =
    extractMatchCandidates(html);

  console.log(
    `Artigos encontrados: ${articles.length}`
  );

  for (const article of articles) {

    const category =
      classifyArticle(
        article.title
      );

    await saveClubArticle(
      clubSourceId,
      article.title,
      article.text,
      article.url,
      category
    );

    console.log(
      `✓ [${category}] ${article.title}`
    );
  }
}

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });