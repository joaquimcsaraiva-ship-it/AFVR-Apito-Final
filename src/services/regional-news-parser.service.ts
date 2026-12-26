import * as cheerio from "cheerio";

export interface RegionalNewsCandidate {
  title: string;
  articleUrl: string;
  publishedAt: Date | null;
}

export function extractRegionalNewsCandidates(
  html: string,
  baseUrl: string
): RegionalNewsCandidate[] {
  const $ = cheerio.load(html);
  const candidates: RegionalNewsCandidate[] = [];
  const seenUrls = new Set<string>();

  $("article h2 a, article h3 a, h2 a, h3 a").each(
    (_index, element) => {
      const title = $(element)
        .text()
        .replace(/\s+/g, " ")
        .trim();

      const href = $(element).attr("href")?.trim();

      if (!href || title.length < 15) {
        return;
      }

      let articleUrl: string;

      try {
        const parsed = new URL(href, baseUrl);

        if (
          parsed.protocol !== "https:" &&
          parsed.protocol !== "http:"
        ) {
          return;
        }

        articleUrl = parsed.href;
      } catch {
        return;
      }

      if (seenUrls.has(articleUrl)) {
        return;
      }

      const article = $(element).closest("article");

      const dateText =
        article.find("time").attr("datetime") ??
        article.find("time").text().trim();

      const parsedDate = dateText
        ? new Date(dateText)
        : null;

      const publishedAt =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate
          : null;

      seenUrls.add(articleUrl);

      candidates.push({
        title,
        articleUrl,
        publishedAt
      });
    }
  );

  return candidates;
}

export function identifyClubsInRegionalNews(
  title: string,
  clubNames: string[]
): string[] {
  const normalize = (value: string): string =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-PT")
      .replace(/\s+/g, " ")
      .trim();

  const normalizedTitle = normalize(title);
  const matches = new Set<string>();

  for (const clubName of clubNames) {
    const normalizedClub = normalize(clubName);

    if (!normalizedClub) {
      continue;
    }

    const escaped = normalizedClub.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`,
      "u"
    );

    if (pattern.test(normalizedTitle)) {
      matches.add(clubName.trim());
    }
  }

  return [...matches];
}