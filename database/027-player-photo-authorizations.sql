BEGIN;

CREATE TABLE IF NOT EXISTS player_photo_authorizations (
    id BIGSERIAL PRIMARY KEY,

    fpf_player_id BIGINT NOT NULL
        REFERENCES player_profiles(fpf_player_id),

    photo_source VARCHAR(100) NOT NULL,

    evidence_reference TEXT NOT NULL,

    authorized_by VARCHAR(180) NOT NULL,

    authorization_scope TEXT NOT NULL,

    authorization_expires_at TIMESTAMPTZ,

    status VARCHAR(20) NOT NULL
        DEFAULT 'pending',

    reviewed_by VARCHAR(180),

    reviewed_at TIMESTAMPTZ,

    revoked_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    CONSTRAINT player_photo_status_check
        CHECK (
            status IN (
                'pending',
                'approved',
                'rejected',
                'revoked'
            )
        ),

    CONSTRAINT player_photo_evidence_check
        CHECK (
            LENGTH(TRIM(photo_source)) > 0
            AND LENGTH(TRIM(evidence_reference)) > 0
            AND LENGTH(TRIM(authorized_by)) > 0
            AND LENGTH(TRIM(authorization_scope)) > 0
        ),

    CONSTRAINT player_photo_review_check
        CHECK (
            status = 'pending'
            OR (
                reviewed_by IS NOT NULL
                AND reviewed_at IS NOT NULL
            )
        ),

CONSTRAINT player_photo_revocation_check
    CHECK (
        (status = 'revoked' AND revoked_at IS NOT NULL)
        OR
        (status <> 'revoked' AND revoked_at IS NULL)
    ),

CONSTRAINT player_photo_expiration_check
    CHECK (
        authorization_expires_at IS NULL
        OR reviewed_at IS NULL
        OR authorization_expires_at > reviewed_at
    )
);

CREATE INDEX IF NOT EXISTS
    idx_player_photo_authorizations_player
ON player_photo_authorizations(fpf_player_id);

CREATE INDEX IF NOT EXISTS
    idx_player_photo_authorizations_status
ON player_photo_authorizations(status);

COMMIT;