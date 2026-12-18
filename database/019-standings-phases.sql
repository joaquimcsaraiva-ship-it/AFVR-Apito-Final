ALTER TABLE standings
ADD COLUMN IF NOT EXISTS phase_name VARCHAR(100);
ALTER TABLE standings
ADD COLUMN IF NOT EXISTS points_numerator BIGINT;

ALTER TABLE standings
ADD COLUMN IF NOT EXISTS points_denominator BIGINT;
ALTER TABLE standings
ADD CONSTRAINT standings_fractional_points_check
CHECK (
  (
    points_numerator IS NULL
    AND points_denominator IS NULL
  )
  OR
  (
    points_numerator >= 0
    AND points_denominator > 0
  )
);
ALTER TABLE standings
DROP CONSTRAINT IF EXISTS standings_unique_team;

ALTER TABLE standings
ADD CONSTRAINT standings_unique_team
UNIQUE NULLS NOT DISTINCT (
  competition_id,
  phase_name,
  group_name,
  team_name
);