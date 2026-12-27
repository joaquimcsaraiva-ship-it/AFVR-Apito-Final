BEGIN;

CREATE TABLE IF NOT EXISTS match_reconciliations (
    id BIGSERIAL PRIMARY KEY,

    synthetic_match_id BIGINT NOT NULL
        REFERENCES matches(id)
        ON DELETE RESTRICT,

    official_match_id BIGINT NOT NULL
        REFERENCES matches(id)
        ON DELETE RESTRICT,

    synthetic_external_id TEXT NOT NULL,

    reason VARCHAR(100) NOT NULL
        DEFAULT 'fpf_reschedule',

    status VARCHAR(20) NOT NULL
        DEFAULT 'pending_review'
        CHECK (
            status IN (
                'pending_review',
                'confirmed',
                'rejected'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    reviewed_at TIMESTAMPTZ,

    CONSTRAINT match_reconciliations_distinct_matches
        CHECK (synthetic_match_id <> official_match_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS
    match_reconciliations_synthetic_unique
ON match_reconciliations(synthetic_match_id);

CREATE INDEX IF NOT EXISTS
    match_reconciliations_official_idx
ON match_reconciliations(official_match_id);

CREATE INDEX IF NOT EXISTS
    match_reconciliations_status_idx
ON match_reconciliations(status);

COMMIT;