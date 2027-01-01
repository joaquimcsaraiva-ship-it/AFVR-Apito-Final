BEGIN;

-- Permitir estados de auditoria mais longos.
ALTER TABLE player_photo_upload_audit
ALTER COLUMN status TYPE VARCHAR(40);

-- Permitir auditorias que necessitam de reconciliacao.
-- Preserva todos os estados anteriormente existentes.

ALTER TABLE player_photo_upload_audit
DROP CONSTRAINT IF EXISTS
    player_photo_upload_status_check;

ALTER TABLE player_photo_upload_audit
ADD CONSTRAINT player_photo_upload_status_check
CHECK (
    status IN (
        'pending',
        'completed',
        'failed',
        'rejected',
        'reconciliation_required'
    )
);

-- Registar a ultima atualizacao da auditoria.

ALTER TABLE player_photo_upload_audit
ADD COLUMN IF NOT EXISTS
    updated_at TIMESTAMPTZ NOT NULL
    DEFAULT NOW();

-- Identificar auditorias pendentes de reconciliacao.

CREATE INDEX IF NOT EXISTS
    idx_player_photo_upload_reconciliation
ON player_photo_upload_audit (
    status,
    updated_at
)
WHERE status = 'reconciliation_required';

COMMIT;
