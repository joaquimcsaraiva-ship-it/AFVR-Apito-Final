ALTER TABLE competitions
ADD COLUMN IF NOT EXISTS competition_format VARCHAR(30) NOT NULL DEFAULT 'league';

ALTER TABLE competitions
DROP CONSTRAINT IF EXISTS competitions_format_check;

ALTER TABLE competitions
ADD CONSTRAINT competitions_format_check
CHECK (
  competition_format IN (
    'league',
    'knockout',
    'single_match',
    'group_knockout'
  )
);

UPDATE competitions
SET competition_format = 'single_match'
WHERE id IN (22, 23, 24, 34);

UPDATE competitions
SET competition_format = 'knockout'
WHERE id IN (25, 26, 27, 28, 29, 30, 31, 32, 33);