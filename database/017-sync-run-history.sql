CREATE TABLE IF NOT EXISTS sync_run_history (
  id BIGSERIAL PRIMARY KEY,

  source VARCHAR(20) NOT NULL,

  status VARCHAR(20) NOT NULL
    CHECK (
      status IN (
        'running',
        'completed',
        'failed',
        'skipped',
        'blocked'
      )
    ),

  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  finished_at TIMESTAMPTZ,

  competitions_synced INTEGER NOT NULL DEFAULT 0
    CHECK (competitions_synced >= 0),

  matches_saved INTEGER NOT NULL DEFAULT 0
    CHECK (matches_saved >= 0),

  failed INTEGER NOT NULL DEFAULT 0
    CHECK (failed >= 0),

  message TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS
  sync_run_history_source_started_idx
ON sync_run_history (
  source,
  started_at DESC
);