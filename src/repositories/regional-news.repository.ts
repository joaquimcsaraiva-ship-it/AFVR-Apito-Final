import pool from "../config/database";

export interface RegionalNewsArticle {
  id: number;
  sourceName: string;
  title: string;
  summary: string | null;
  articleUrl: string;
  category: string | null;
  publishedAt: Date | null;
  relevance: "primary" | "secondary";
}

export async function listRegionalNewsByClub(
  clubName: string,
  limit = 10
): Promise<RegionalNewsArticle[]> {
  const clubAliases: Record<string, string> = {
    "Vilar de Perdizes": "Gd Vilar Perdizes",
    "Pedras Salgadas": "Juv. Pedras Salgadas Adrc"
  };

  const trimmedName = clubName.trim();
  const normalizedName =
    clubAliases[trimmedName] ?? trimmedName;

  if (!normalizedName || normalizedName.length > 180) {
    return [];
  }

  const safeLimit = Number.isFinite(limit)
    ? Math.min(Math.max(Math.trunc(limit), 1), 30)
    : 10;

  const result = await pool.query(
    `
      SELECT
        a.id,
        s.name AS source_name,
        a.title,
        a.summary,
        a.article_url,
        a.category,
        a.published_at,
        c.relevance
      FROM regional_news_articles a
      JOIN regional_news_sources s
        ON s.id = a.source_id
      JOIN regional_news_clubs c
        ON c.article_id = a.id
      WHERE LOWER(TRIM(c.club_name)) = LOWER($1)
        AND s.active = TRUE
      ORDER BY
        CASE WHEN c.relevance = 'primary' THEN 0 ELSE 1 END,
        a.published_at DESC NULLS LAST,
        a.collected_at DESC,
        a.id DESC
      LIMIT $2
    `,
    [normalizedName, safeLimit]
  );

  return result.rows.map((row) => ({
    id: Number(row.id),
    sourceName: String(row.source_name),
    title: String(row.title),
    summary:
      row.summary == null ? null : String(row.summary),
    articleUrl: String(row.article_url),
    category:
      row.category == null ? null : String(row.category),
    publishedAt:
      row.published_at == null
        ? null
        : new Date(row.published_at),
    relevance:
      row.relevance === "primary"
        ? "primary"
        : "secondary"
  }));
}

export async function saveRegionalNewsSource(
  name: string,
  websiteUrl: string
): Promise<number> {
  const normalizedName = name.trim();
  const normalizedUrl = websiteUrl.trim();

  if (!normalizedName || normalizedName.length > 180) {
    throw new Error("Nome da fonte regional inválido.");
  }

  const url = new URL(normalizedUrl);

  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("URL da fonte regional inválido.");
  }

  const result = await pool.query<{ id: string | number }>(
    `
      INSERT INTO regional_news_sources (
        name,
        website_url
      )
      VALUES ($1, $2)
      ON CONFLICT (name)
      DO UPDATE SET
        website_url = EXCLUDED.website_url,
        updated_at = NOW()
      RETURNING id
    `,
    [normalizedName, url.toString()]
  );

  return Number(result.rows[0].id);
}

export async function saveRegionalNewsArticle(
  sourceId: number,
  title: string,
  articleUrl: string,
  summary: string | null = null,
  category: string | null = null,
  publishedAt: Date | null = null
): Promise<number> {
  const normalizedTitle = title.trim();
  const normalizedUrl = articleUrl.trim();

  if (!Number.isSafeInteger(sourceId) || sourceId <= 0) {
    throw new Error("Fonte regional inválida.");
  }

  if (!normalizedTitle) {
    throw new Error("Título da notícia inválido.");
  }

  const url = new URL(normalizedUrl);

  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("URL da notícia inválido.");
  }

  const result = await pool.query<{ id: string | number }>(
    `
      INSERT INTO regional_news_articles (
        source_id,
        article_url,
        title,
        summary,
        category,
        published_at
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (article_url)
      DO UPDATE SET
        title = EXCLUDED.title,
        summary = EXCLUDED.summary,
        category = EXCLUDED.category,
        published_at = EXCLUDED.published_at
      RETURNING id
    `,
    [
      sourceId,
      url.toString(),
      normalizedTitle,
      summary,
      category,
      publishedAt
    ]
  );

  return Number(result.rows[0].id);
}

export async function associateRegionalNewsWithClub(
  articleId: number,
  clubName: string,
  relevance: "primary" | "secondary" = "primary"
): Promise<void> {
  const clubAliases: Record<string, string> = {
    "Vilar de Perdizes": "Gd Vilar Perdizes",
    "Pedras Salgadas": "Juv. Pedras Salgadas Adrc"
  };

  const trimmedName = clubName.trim();
  const normalizedName =
    clubAliases[trimmedName] ?? trimmedName;

  if (!Number.isSafeInteger(articleId) || articleId <= 0) {
    throw new Error("Identificador de artigo inválido.");
  }

  if (!normalizedName || normalizedName.length > 180) {
    throw new Error("Nome de clube inválido.");
  }

  await pool.query(
    `
INSERT INTO regional_news_clubs (
  article_id,
  club_name,
  relevance
)
VALUES ($1, $2, $3)
ON CONFLICT (article_id, club_name)
DO UPDATE SET
  relevance = EXCLUDED.relevance
    `,
    [articleId, normalizedName, relevance]
  );
}

export interface RegionalNewsSource {
  id: number;
  name: string;
  websiteUrl: string;
}

export async function listActiveRegionalNewsSources(): Promise<
  RegionalNewsSource[]
> {
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        website_url
      FROM regional_news_sources
      WHERE active = TRUE
      ORDER BY name ASC
    `
  );

  return result.rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    websiteUrl: String(row.website_url)
  }));
}