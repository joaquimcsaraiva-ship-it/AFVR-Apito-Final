BEGIN;

-- Perfis individuais dos jogadores.
-- As fotografias apenas podem ser publicadas
-- quando existir autorizacao documentada.

CREATE TABLE IF NOT EXISTS player_profiles (
    id BIGSERIAL PRIMARY KEY,

    fpf_player_id BIGINT NOT NULL UNIQUE
        CHECK (fpf_player_id > 0),

    display_name VARCHAR(180) NOT NULL
        CHECK (LENGTH(TRIM(display_name)) > 0),

    photo_url TEXT,

    photo_source VARCHAR(100),

    photo_authorized BOOLEAN NOT NULL
        DEFAULT FALSE,

    photo_authorized_at TIMESTAMPTZ,

    photo_authorized_by VARCHAR(180),

    photo_authorization_scope TEXT,

    photo_authorization_expires_at TIMESTAMPTZ,

    photo_authorization_revoked_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    CONSTRAINT player_photo_authorization_check
        CHECK (
            photo_authorized = FALSE
            OR (
                photo_url IS NOT NULL
                AND LENGTH(TRIM(photo_url)) > 0

                AND photo_source IS NOT NULL
                AND LENGTH(TRIM(photo_source)) > 0

                AND photo_authorized_at IS NOT NULL

                AND photo_authorized_by IS NOT NULL
                AND LENGTH(TRIM(photo_authorized_by)) > 0

                AND photo_authorization_scope IS NOT NULL
                AND LENGTH(TRIM(photo_authorization_scope)) > 0

                AND photo_authorization_revoked_at IS NULL

                AND (
                    photo_authorization_expires_at IS NULL
                    OR photo_authorization_expires_at >
                       photo_authorized_at
                )
            )
        )
);

CREATE INDEX IF NOT EXISTS idx_player_profiles_name
ON player_profiles(display_name);

COMMIT;