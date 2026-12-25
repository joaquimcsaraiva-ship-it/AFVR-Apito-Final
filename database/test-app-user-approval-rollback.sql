\set ON_ERROR_STOP on

BEGIN;

DO $$
BEGIN
  IF current_database() <> 'afvr_resultados_fpf_integration' THEN
    RAISE EXCEPTION 'TESTE BLOQUEADO: base de dados incorreta.';
  END IF;

  IF EXISTS (SELECT 1 FROM app_users)
     OR EXISTS (SELECT 1 FROM app_user_audit) THEN
    RAISE EXCEPTION 'TESTE BLOQUEADO: tabelas nao estao vazias.';
  END IF;
END
$$;

DO $$
DECLARE
  test_user_id BIGINT;
  updated_count INTEGER;
BEGIN
  INSERT INTO app_users (
    name,
    email,
    password_hash
  )
  VALUES (
    'Utilizador Teste Aprovacao AFVR',
    'teste-aprovacao-afvr@example.invalid',
    'hash-ficticio-apenas-para-teste'
  )
  RETURNING id INTO test_user_id;

  UPDATE app_users
  SET
    status = 'approved',
    approved_at = NOW(),
    approved_by = 'admin-teste',
    updated_at = NOW()
  WHERE id = test_user_id
    AND status = 'pending';

  GET DIAGNOSTICS updated_count = ROW_COUNT;

  IF updated_count <> 1 THEN
    RAISE EXCEPTION 'TESTE FALHOU: aprovacao nao efetuada.';
  END IF;

  INSERT INTO app_user_audit (
    user_id,
    action,
    previous_status,
    new_status,
    performed_by
  )
  VALUES (
    test_user_id,
    'approved',
    'pending',
    'approved',
    'admin-teste'
  );

  IF NOT EXISTS (
    SELECT 1
    FROM app_users
    WHERE id = test_user_id
      AND status = 'approved'
      AND approved_by = 'admin-teste'
  ) THEN
    RAISE EXCEPTION 'TESTE FALHOU: estado incorreto.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM app_user_audit
    WHERE user_id = test_user_id
      AND action = 'approved'
      AND previous_status = 'pending'
      AND new_status = 'approved'
  ) THEN
    RAISE EXCEPTION 'TESTE FALHOU: auditoria ausente.';
  END IF;

  RAISE NOTICE 'TESTE APROVACAO: OK';
END
$$;

ROLLBACK;