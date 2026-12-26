-- 022 - Noticias regionais do AFVR Apito Final

CREATE TABLE IF NOT EXISTS regional_news_sources (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(180) NOT NULL UNIQUE,
    website_url TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS regional_news_articles (
    id BIGSERIAL PRIMARY KEY,
    source_id BIGINT NOT NULL
        REFERENCES regional_news_sources(id)
        ON DELETE RESTRICT,
    article_url TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    summary TEXT,
    category VARCHAR(80),
    published_at TIMESTAMPTZ,
    collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS regional_news_clubs (
    article_id BIGINT NOT NULL
        REFERENCES regional_news_articles(id)
        ON DELETE CASCADE,
    club_name VARCHAR(180) NOT NULL,
    PRIMARY KEY (article_id, club_name)
);

CREATE INDEX IF NOT EXISTS idx_regional_news_published
ON regional_news_articles(published_at DESC);

CREATE INDEX IF NOT EXISTS idx_regional_news_clubs_name
ON regional_news_clubs(club_name);