import pool from "../config/database";

export interface EditorialArticle {
  id: number;
  clubNames?: string[];
  title: string;
  summary: string | null;
  body: string;
  category: string | null;
  imageUrl: string | null;
  imageCaption: string | null;
  author: string;
  status: "draft" | "published";
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export interface CreateEditorialArticleInput {
  title: string;
  summary?: string | null;
  body: string;
  category?: string | null;
  author: string;
  imageUrl?: string | null;
  imageCaption?: string | null;
}

export async function createEditorialDraft(
  input: CreateEditorialArticleInput
): Promise<number> {
const result = await pool.query<{ id: string }>(
  `
    INSERT INTO editorial_articles (
      title,
      summary,
      body,
      category,
      author,
      image_url,
      image_caption,
      status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft')
    RETURNING id
  `,
  [
    input.title.trim(),
    input.summary?.trim() || null,
    input.body.trim(),
    input.category?.trim() || null,
    input.author.trim(),
    input.imageUrl === undefined || input.imageUrl === null
  ? null
  : input.imageUrl.trim(),

input.imageCaption === undefined || input.imageCaption === null
  ? null
  : input.imageCaption.trim()
  ]
);

  return Number(result.rows[0].id);
}

export async function listEditorialArticles():
  Promise<EditorialArticle[]> {
  const result = await pool.query(
    `
      SELECT
        id,
        title,
        summary,
        body,
        category,
        image_url AS "imageUrl",
        image_caption AS "imageCaption",
        author,
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt",
        published_at AS "publishedAt",
COALESCE(
  (
    SELECT ARRAY_AGG(c.club_name ORDER BY c.club_name)
    FROM editorial_article_clubs c
    WHERE c.article_id = editorial_articles.id
  ),
  ARRAY[]::varchar[]
) AS "clubNames"
      FROM editorial_articles
      ORDER BY created_at DESC, id DESC
    `
  );

  return result.rows.map(row => ({
    ...row,
    id: Number(row.id)
  })) as EditorialArticle[];
}
export interface UpdateEditorialDraftInput {
  title: string;
  summary?: string | null;
  body: string;
  category?: string | null;
  imageUrl?: string | null;
  imageCaption?: string | null;
}

export async function updateEditorialDraft(
  id: number,
  input: UpdateEditorialDraftInput
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE editorial_articles
      SET
  title = $2,
  summary = $3,
  body = $4,
  category = $5,
  image_url = CASE
  WHEN $6::text IS NULL THEN image_url
  ELSE NULLIF($6::text, '')
END,
image_caption = CASE
  WHEN $7::text IS NULL THEN image_caption
  ELSE NULLIF($7::text, '')
END,
  updated_at = NOW()

      WHERE id = $1
        AND status = 'draft'
      RETURNING id
    `,
[
  id,
  input.title.trim(),
  input.summary?.trim() || null,
  input.body.trim(),
  input.category?.trim() || null,
input.imageUrl == null
  ? null
  : input.imageUrl.trim(),

input.imageCaption == null
  ? null
  : input.imageCaption.trim()
]
  );

  return (result.rowCount ?? 0) > 0;
}
export async function publishEditorialArticle(
  id: number
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE editorial_articles
      SET
        status = 'published',
        published_at = COALESCE(published_at, NOW()),
        updated_at = NOW()
      WHERE id = $1
        AND status = 'draft'
      RETURNING id
    `,
    [id]
  );

  return (result.rowCount ?? 0) > 0;
}
export async function unpublishEditorialArticle(
  id: number
): Promise<boolean> {
  const result = await pool.query(
    `
      UPDATE editorial_articles
      SET
        status = 'draft',
        updated_at = NOW()
      WHERE id = $1
        AND status = 'published'
      RETURNING id
    `,
    [id]
  );

  return (result.rowCount ?? 0) > 0;
}
export async function listPublishedEditorialArticles(
  limit = 20
): Promise<EditorialArticle[]> {
  const safeLimit = Math.min(
    Math.max(Math.trunc(limit), 1),
    50
  );

  const result = await pool.query(
    `
      SELECT
        id,
        title,
        summary,
        body,
        category,
        image_url AS "imageUrl",
        image_caption AS "imageCaption",
        author,
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt",
        published_at AS "publishedAt"
      FROM editorial_articles
      WHERE status = 'published'
      ORDER BY published_at DESC, id DESC
      LIMIT $1
    `,
    [safeLimit]
  );

  return result.rows.map(row => ({
    ...row,
    id: Number(row.id)
  })) as EditorialArticle[];
}
export async function getPublishedEditorialArticleById(
  id: number
): Promise<EditorialArticle | null> {
  const result = await pool.query(
    `
      SELECT
        id,
        title,
        summary,
        body,
        category,
        image_url AS "imageUrl",
        image_caption AS "imageCaption",
        author,
        status,
        created_at AS "createdAt",
        updated_at AS "updatedAt",
        published_at AS "publishedAt"
      FROM editorial_articles
      WHERE id = $1
        AND status = 'published'
      LIMIT 1
    `,
    [id]
  );

  if (!result.rows.length) {
    return null;
  }

  return {
    ...result.rows[0],
    id: Number(result.rows[0].id)
  } as EditorialArticle;
}
export async function deleteEditorialDraft(
  id: number
): Promise<boolean> {
  const result = await pool.query(
    `
      DELETE FROM editorial_articles
      WHERE id = $1
        AND status = 'draft'
      RETURNING id
    `,
    [id]
  );

  return (result.rowCount ?? 0) > 0;
}
export async function listPublishedEditorialArticlesByClub(
  clubName: string,
  limit = 10
): Promise<EditorialArticle[]> {
  const safeLimit = Math.min(
    Math.max(Math.trunc(limit), 1),
    50
  );

  const result = await pool.query(
    `
      SELECT
        a.id,
        a.title,
        a.summary,
        a.body,
        a.category,
        a.image_url AS "imageUrl",
        a.image_caption AS "imageCaption",
        a.author,
        a.status,
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt",
        a.published_at AS "publishedAt"
      FROM editorial_articles a
      INNER JOIN editorial_article_clubs c
        ON c.article_id = a.id
      WHERE a.status = 'published'
        AND LOWER(TRIM(c.club_name)) = LOWER(TRIM($1))
      ORDER BY a.published_at DESC, a.id DESC
      LIMIT $2
    `,
    [clubName, safeLimit]
  );

  return result.rows.map(row => ({
    ...row,
    id: Number(row.id)
  })) as EditorialArticle[];
}
export async function replaceEditorialArticleClubs(
  articleId: number,
  clubNames: string[]
): Promise<void> {
  if (!Number.isSafeInteger(articleId) || articleId <= 0) {
    throw new Error("Identificador da notícia inválido.");
  }

  const normalizedClubs = [
    ...new Map(
      clubNames
        .map(name => name.trim())
        .filter(Boolean)
        .map(name => [name.toLocaleLowerCase("pt-PT"), name])
    ).values()
  ];

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const article = await client.query(
      "SELECT id FROM editorial_articles WHERE id = $1 FOR UPDATE",
      [articleId]
    );

    if (!article.rowCount) {
      throw new Error("Notícia não encontrada.");
    }

    await client.query(
      "DELETE FROM editorial_article_clubs WHERE article_id = $1",
      [articleId]
    );

    for (const clubName of normalizedClubs) {
      await client.query(
        `INSERT INTO editorial_article_clubs
         (article_id, club_name)
         VALUES ($1, $2)`,
        [articleId, clubName]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
export async function updateEditorialDraftWithClubs(
  id: number,
  input: UpdateEditorialDraftInput,
  clubNames: string[]
): Promise<boolean> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
        UPDATE editorial_articles
        SET
          title = $2,
          summary = $3,
          body = $4,
          category = $5,
          image_url = CASE
            WHEN $6::text IS NULL THEN image_url
            ELSE NULLIF($6::text, '')
          END,
          image_caption = CASE
            WHEN $7::text IS NULL THEN image_caption
            ELSE NULLIF($7::text, '')
          END,
          updated_at = NOW()
        WHERE id = $1
          AND status = 'draft'
        RETURNING id
      `,
      [
        id,
        input.title.trim(),
        input.summary?.trim() || null,
        input.body.trim(),
        input.category?.trim() || null,
        input.imageUrl == null ? null : input.imageUrl.trim(),
        input.imageCaption == null ? null : input.imageCaption.trim()
      ]
    );

    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return false;
    }

    await client.query(
      "DELETE FROM editorial_article_clubs WHERE article_id = $1",
      [id]
    );

    const uniqueClubs = [
      ...new Map(
        clubNames.map(name => [
          name.trim().toLocaleLowerCase("pt-PT"),
          name.trim()
        ])
      ).values()
    ];

    for (const clubName of uniqueClubs) {
      await client.query(
        `INSERT INTO editorial_article_clubs
         (article_id, club_name)
         VALUES ($1, $2)`,
        [id, clubName]
      );
    }

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
export async function createEditorialDraftWithClubs(
  input: CreateEditorialArticleInput,
  clubNames: string[]
): Promise<number> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query<{ id: string }>(
      `
        INSERT INTO editorial_articles (
          title,
          summary,
          body,
          category,
          author,
          image_url,
          image_caption,
          status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft')
        RETURNING id
      `,
      [
        input.title.trim(),
        input.summary?.trim() || null,
        input.body.trim(),
        input.category?.trim() || null,
        input.author.trim(),
        input.imageUrl?.trim() || null,
        input.imageCaption?.trim() || null
      ]
    );

    const articleId = Number(result.rows[0].id);

    const uniqueClubs = [
      ...new Map(
        clubNames.map(name => [
          name.trim().toLocaleLowerCase("pt-PT"),
          name.trim()
        ])
      ).values()
    ];

    for (const clubName of uniqueClubs) {
      await client.query(
        `
          INSERT INTO editorial_article_clubs (
            article_id,
            club_name
          )
          VALUES ($1, $2)
        `,
        [articleId, clubName]
      );
    }

    await client.query("COMMIT");

    return articleId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}