BEGIN;

-- Associar cada autorizacao a uma fotografia especifica.
-- Os registos existentes permanecem intactos.
-- NULL significa que a fotografia ainda nao foi identificada.

ALTER TABLE player_photo_authorizations
ADD COLUMN IF NOT EXISTS photo_sha256 VARCHAR(64);

-- Validar o formato hexadecimal SHA-256.
-- Registos antigos com NULL continuam validos.

ALTER TABLE player_photo_authorizations
DROP CONSTRAINT IF EXISTS player_photo_sha256_check;

ALTER TABLE player_photo_authorizations
ADD CONSTRAINT player_photo_sha256_check
CHECK (
    photo_sha256 IS NULL
    OR photo_sha256 ~ '^[a-f0-9]{64}$'
);

-- Facilitar a pesquisa por jogador e fotografia.

CREATE INDEX IF NOT EXISTS
    idx_player_photo_authorizations_identity
ON player_photo_authorizations (
    fpf_player_id,
    photo_sha256
);

COMMIT;
