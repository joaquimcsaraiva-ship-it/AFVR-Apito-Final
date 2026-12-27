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

      const article = $(element).closest(
  "article, .td_module_wrap"
);

const category = article
  .find(".td-post-category")
  .first()
  .text()
  .trim()
  .toLocaleLowerCase("pt-PT");

if (category && category !== "futebol") {
  return;
}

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
export const REGIONAL_CLUB_ALIASES: Record<string, string[]> = {
  "Gd Vilar Perdizes": [
    "Vilar de Perdizes"
  ],
  "Juv. Pedras Salgadas Adrc": [
    "Juventude de Pedras Salgadas",
    "Pedras Salgadas"
  ],

  "SC Vila Real": [
    "Sport Clube Vila Real"
  ],
  "GD Chaves": [
    "Grupo Desportivo de Chaves",
    "Desportivo de Chaves"
  ],
  "CDC Montalegre": [
    "Centro Desportivo e Cultural de Montalegre"
  ],
  "FC Santa Marta": [
    "Futebol Clube de Santa Marta"
  ],
  "Abambres SC": [
    "Abambres Sport Clube"
  ]
};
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
    const clubVariants = [
  clubName,
  ...(REGIONAL_CLUB_ALIASES[clubName] ?? [])
];

const normalizedVariants = clubVariants
  .map(normalize)
  .filter(Boolean);

for (const normalizedClub of normalizedVariants) {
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
    break;
  }
}
  }
if (
  clubNames.includes("SC Vila Real") &&
  /(?:^|\n)\s*vila real\s*:/im.test(title) &&
  /\bo vila real\b/i.test(title)
) {
  matches.add("SC Vila Real");
}
  return [...matches];
}

export function extractRegionalArticleBody(
  html: string
): string {
  const $ = cheerio.load(html);

  const paragraphs = $(".td-post-content p")
    .map((_index, element) =>
      $(element)
        .text()
        .replace(/\s+/g, " ")
        .trim()
    )
    .get()
    .filter((text) => text.length > 20);

  return paragraphs.join("\n\n");
}
export type RegionalClubRelevance =
  "primary" | "secondary";

export function classifyRegionalClubRelevance(
  title: string,
  articleBody: string,
  clubName: string
): RegionalClubRelevance {
  const titleMatches = identifyClubsInRegionalNews(
    title,
    [clubName]
  );

  if (titleMatches.length > 0) {
    return "primary";
  }
  const clubVariants = [
    clubName,
    ...(REGIONAL_CLUB_ALIASES[clubName] ?? []),
    ...(clubName === "SC Vila Real" ? ["Vila Real"] : [])
  ];

  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-PT")
      .trim();

  const normalizedBody = normalize(articleBody);

  const hasTeamLine = clubVariants.some((variant) => {
    const escaped = normalize(variant).replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    return new RegExp(
      `(?:^|\\n)\\s*${escaped}\\s*:`,
      "im"
    ).test(normalizedBody);
  });

  if (
    hasTeamLine &&
    identifyClubsInRegionalNews(
      articleBody,
      [clubName]
    ).includes(clubName)
  ) {
    return "primary";
  }
  return "secondary";
}
