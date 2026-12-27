-- 023 - Relevancia dos clubes nas noticias regionais

ALTER TABLE regional_news_clubs
ADD COLUMN relevance VARCHAR(20)
NOT NULL DEFAULT 'primary';

ALTER TABLE regional_news_clubs
ADD CONSTRAINT chk_regional_news_relevance
CHECK (relevance IN ('primary', 'secondary'));