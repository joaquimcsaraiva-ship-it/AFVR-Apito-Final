BEGIN;

-- Historico das decisoes administrativas sobre utilizadores.
-- Cada decisao identifica o utilizador, a acao e o responsavel.

CREATE TABLE IF NOT EXISTS app_user_audit (
    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL,

    action VARCHAR(20) NOT NULL
        CHECK (
            action IN (
                'approved',
                'rejected',
                'suspended'
            )
        ),

    previous_status VARCHAR(20) NOT NULL
        CHECK (
            previous_status IN (
                'pending',
                'approved',
                'rejected',
                'suspended'
            )
        ),

    new_status VARCHAR(20) NOT NULL
        CHECK (
            new_status IN (
                'pending',
                'approved',
                'rejected',
                'suspended'
            )
        ),

    performed_by VARCHAR(180) NOT NULL,

    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT app_user_audit_user_fk
        FOREIGN KEY (user_id)
        REFERENCES app_users(id)
        ON DELETE RESTRICT,

    CONSTRAINT app_user_audit_performed_by_not_empty
        CHECK (LENGTH(TRIM(performed_by)) > 0),

    CONSTRAINT app_user_audit_status_changed
        CHECK (previous_status <> new_status),

    CONSTRAINT app_user_audit_action_matches_status
        CHECK (action = new_status)
);

-- Consultar rapidamente o historico de cada utilizador.
CREATE INDEX IF NOT EXISTS idx_app_user_audit_user
ON app_user_audit(user_id, performed_at DESC);

-- Consultar as decisoes por ordem cronologica.
CREATE INDEX IF NOT EXISTS idx_app_user_audit_date
ON app_user_audit(performed_at DESC);

COMMIT;