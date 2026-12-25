import pool from "../config/database";

export interface ClubNewsArticle {
  id: number;
  clubName: string;
  title: string;
  summary: string;
  category: string | null;
  articleUrl: string | null;
  publishedAt: Date | null;
  scrapedAt: Date;
}

export async function listClubNews(
  clubName: string,
  limit = 10
): Promise<ClubNewsArticle[]> {
  const normalizedName = clubName.trim();

  if (!normalizedName || normalizedName.length > 180) {
    return [];
  }

  const safeLimit = Math.min(
    Math.max(Math.trunc(limit) || 10, 1),
    30
  );

  const result = await pool.query(
    `
      SELECT
        a.id,
        s.club_name,
        a.title,
        LEFT(COALESCE(a.content, ''), 500) AS summary,
        a.category,
        a.article_url,
        a.published_at,
        a.scraped_at
      FROM club_articles a
      JOIN club_sources s
        ON s.id = a.club_source_id
      WHERE LOWER(TRIM(s.club_name)) = LOWER($1)
        AND s.active = TRUE
      ORDER BY
        a.published_at DESC NULLS LAST,
        a.scraped_at DESC,
        a.id DESC
      LIMIT $2
    `,
    [normalizedName, safeLimit]
  );

  return result.rows.map((row) => ({
    id: Number(row.id),
    clubName: String(row.club_name),
    title: String(row.title),
    summary: String(row.summary || ""),
    category:
      row.category == null
        ? null
        : String(row.category),
    articleUrl:
      row.article_url == null
        ? null
        : String(row.article_url),
    publishedAt:
      row.published_at == null
        ? null
        : new Date(row.published_at),
    scrapedAt: new Date(row.scraped_at)
  }));
}