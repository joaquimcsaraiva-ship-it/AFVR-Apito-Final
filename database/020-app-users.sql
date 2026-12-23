BEGIN;

-- Contas de utilizadores do AFVR Apito Final.
-- Todas as novas contas aguardam aprovacao administrativa.

CREATE TABLE IF NOT EXISTS app_users (
    id BIGSERIAL PRIMARY KEY,

    name VARCHAR(180) NOT NULL,

    email VARCHAR(254) NOT NULL,

    password_hash TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'approved',
                'rejected',
                'suspended'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    approved_at TIMESTAMPTZ,

    approved_by VARCHAR(180),

    CONSTRAINT app_users_name_not_empty
        CHECK (LENGTH(TRIM(name)) > 0),

    CONSTRAINT app_users_email_not_empty
        CHECK (LENGTH(TRIM(email)) > 0),

    CONSTRAINT app_users_password_hash_not_empty
        CHECK (LENGTH(TRIM(password_hash)) > 0)
);

-- Impedir contas duplicadas com emails iguais,
-- independentemente de maiusculas ou minusculas.

CREATE UNIQUE INDEX IF NOT EXISTS idx_app_users_email_unique
ON app_users (LOWER(email));

-- Facilitar a consulta dos pedidos pendentes.

CREATE INDEX IF NOT EXISTS idx_app_users_status
ON app_users(status);

COMMIT;