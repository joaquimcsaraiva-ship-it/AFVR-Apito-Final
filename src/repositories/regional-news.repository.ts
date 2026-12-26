import pool from "../config/database";

export interface RegionalNewsArticle {
  id: number;
  sourceName: string;
  title: string;
  summary: string | null;
  articleUrl: string;
  category: string | null;
  publishedAt: Date | null;
}

export async function listRegionalNewsByClub(
  clubName: string,
  limit = 10
): Promise<RegionalNewsArticle[]> {
  const normalizedName = clubName.trim();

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
        a.published_at
      FROM regional_news_articles a
      JOIN regional_news_sources s
        ON s.id = a.source_id
      JOIN regional_news_clubs c
        ON c.article_id = a.id
      WHERE LOWER(TRIM(c.club_name)) = LOWER($1)
        AND s.active = TRUE
      ORDER BY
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
        : new Date(row.published_at)
  }));
}