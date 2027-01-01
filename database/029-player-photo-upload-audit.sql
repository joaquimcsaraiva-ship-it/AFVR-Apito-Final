BEGIN;

-- Historico de carregamentos de fotografias dos jogadores.
-- Cada registo identifica a fotografia, a autorizacao
-- e o resultado da operacao.

CREATE TABLE IF NOT EXISTS player_photo_upload_audit (
    id BIGSERIAL PRIMARY KEY,

    fpf_player_id BIGINT NOT NULL
        REFERENCES player_profiles(fpf_player_id),

    photo_sha256 VARCHAR(64) NOT NULL,

    authorization_id BIGINT
        REFERENCES player_photo_authorizations(id),

    photo_source VARCHAR(100) NOT NULL,

    cloudinary_asset_id TEXT,
    cloudinary_public_id TEXT,

    status VARCHAR(20) NOT NULL,

    performed_by VARCHAR(180) NOT NULL,

    error_code VARCHAR(100),

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    CONSTRAINT player_photo_upload_hash_check
        CHECK (
            photo_sha256 ~ '^[a-f0-9]{64}$'
        ),

    CONSTRAINT player_photo_upload_status_check
    CHECK (
        status IN (
            'pending',
            'completed',
            'failed',
            'rejected'
        )
    ),

    CONSTRAINT player_photo_upload_source_check
        CHECK (
            LENGTH(TRIM(photo_source)) > 0
        ),

    CONSTRAINT player_photo_upload_actor_check
        CHECK (
            LENGTH(TRIM(performed_by)) > 0
        ),

    CONSTRAINT player_photo_upload_completed_check
        CHECK (
            status <> 'completed'
            OR (
                authorization_id IS NOT NULL
                AND cloudinary_asset_id IS NOT NULL
                AND cloudinary_public_id IS NOT NULL
            )
        )
);

CREATE INDEX IF NOT EXISTS
    idx_player_photo_upload_audit_player
ON player_photo_upload_audit (
    fpf_player_id,
    created_at DESC
);

CREATE INDEX IF NOT EXISTS
    idx_player_photo_upload_audit_authorization
ON player_photo_upload_audit (
    authorization_id
);

CREATE INDEX IF NOT EXISTS
    idx_player_photo_upload_audit_status
ON player_photo_upload_audit (
    status
);

COMMIT;