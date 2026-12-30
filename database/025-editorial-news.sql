-- 025 - Gestão editorial de notícias AFVR Apito Final

BEGIN;

CREATE TABLE IF NOT EXISTS editorial_articles (
    id BIGSERIAL PRIMARY KEY,

    title VARCHAR(250) NOT NULL,
    summary TEXT,
    body TEXT NOT NULL,

    category VARCHAR(80),
    image_url TEXT,
    image_caption TEXT,

    author VARCHAR(180) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at TIMESTAMPTZ,

    CONSTRAINT editorial_articles_title_not_empty
        CHECK (LENGTH(TRIM(title)) > 0),

    CONSTRAINT editorial_articles_body_not_empty
        CHECK (LENGTH(TRIM(body)) > 0),

    CONSTRAINT editorial_articles_published_date
        CHECK (
            status = 'draft'
            OR published_at IS NOT NULL
        )
);

CREATE TABLE IF NOT EXISTS editorial_article_clubs (
    article_id BIGINT NOT NULL
        REFERENCES editorial_articles(id)
        ON DELETE CASCADE,

    club_name VARCHAR(180) NOT NULL,

    PRIMARY KEY (article_id, club_name)
);

CREATE INDEX IF NOT EXISTS idx_editorial_articles_status_date
ON editorial_articles(status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_editorial_article_clubs_name
ON editorial_article_clubs(club_name);

COMMIT;