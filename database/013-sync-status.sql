CREATE TABLE IF NOT EXISTS sync_status (
  source VARCHAR(20) PRIMARY KEY,

  last_success_at TIMESTAMPTZ,

  competitions_synced INTEGER NOT NULL DEFAULT 0
    CHECK (competitions_synced >= 0),

  matches_saved INTEGER NOT NULL DEFAULT 0
    CHECK (matches_saved >= 0),

  failed INTEGER NOT NULL DEFAULT 0
    CHECK (failed >= 0),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);