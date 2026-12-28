import * as cheerio from "cheerio";

export interface MatchCandidate {
  title: string;
  text: string;
  url: string | null;
}

export function extractMatchCandidates(
  html: string,
  baseUrl?: string
): MatchCandidate[] {

  const $ = cheerio.load(html);

  const candidates: MatchCandidate[] = [];
  const seenUrls = new Set<string>();

  $("article h2 a, article h3 a, h2 a, h3 a").each((_index, element) => {

    const title = $(element)
      .text()
      .replace(/\s+/g, " ")
      .trim();

     const href = $(element).attr("href")?.trim();

    if (!href) {
      return;
    }

    let url: string;

    try {
      const parsed = baseUrl
        ? new URL(href, baseUrl)
        : new URL(href);

      if (
        parsed.protocol !== "http:" &&
        parsed.protocol !== "https:"
      ) {
        return;
      }
      if (baseUrl) {
        const base = new URL(baseUrl);

        const normalizeHost = (host: string) =>
          host.toLowerCase().replace(/^www\./, "");

        if (
          normalizeHost(parsed.hostname) !==
          normalizeHost(base.hostname)
        ) {
          return;
        }
      }
      url = parsed.href;
    } catch {
      return;
    }


    if (title.length < 15) {
      return;
    }

    const blockedTerms = [
      "carrinho",
      "finalizar compra",
      "log in",
      "registar",
      "patrocinadores",
      "vantagens parceiros",
      "política de privacidade",
      "termos e condições",
      "brand 22",
      "ver todos os jogadores"
    ];

    const normalized =
      title.toLowerCase();

    if (
      blockedTerms.some(
        term => normalized.includes(term)
      )
    ) {
      return;
    }

    if (seenUrls.has(url)) {
      return;
    }

    seenUrls.add(url);

    candidates.push({
      title,
      text: title,
      url
    });
  });

  return candidates;
}