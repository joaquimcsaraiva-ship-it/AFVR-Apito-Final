BEGIN;

WITH latest_sources AS (
  SELECT DISTINCT ON (ms.match_id, ms.source)
    ms.id,
    ms.match_id,
    ms.source
  FROM match_sources ms
  WHERE ms.source = 'fpf'
  ORDER BY
    ms.match_id,
    ms.source,
    ms.collected_at DESC,
    ms.id DESC
)
UPDATE match_sources ms
SET
  home_score = m.home_score,
  away_score = m.away_score,
  collected_at = NOW()
FROM latest_sources ls
JOIN matches m
  ON m.id = ls.match_id
WHERE ms.id = ls.id
  AND ms.match_id IN (76944, 77037)
  AND ms.source = 'fpf';
WITH ranked_sources AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY match_id, source
      ORDER BY
        collected_at DESC,
        id DESC
    ) AS row_number
  FROM match_sources
)
DELETE FROM match_sources ms
USING ranked_sources rs
WHERE ms.id = rs.id
  AND rs.row_number > 1;

ALTER TABLE match_sources
DROP CONSTRAINT IF EXISTS match_sources_match_source_unique;

ALTER TABLE match_sources
ADD CONSTRAINT match_sources_match_source_unique
UNIQUE (match_id, source);

COMMIT;