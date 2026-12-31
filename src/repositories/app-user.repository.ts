import pool from "../config/database";

export type AppUserStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export interface AppUser {
  id: number;
  name: string;
  email: string;
  status: AppUserStatus;
  createdAt: Date;
  updatedAt: Date;
  approvedAt: Date | null;
  approvedBy: string | null;
}

interface AppUserRow {
  id: number;
  name: string;
  email: string;
  status: AppUserStatus;
  created_at: Date;
  updated_at: Date;
  approved_at: Date | null;
  approved_by: string | null;
}

function mapRow(row: AppUserRow): AppUser {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    approvedAt: row.approved_at,
    approvedBy: row.approved_by
  };
}
export interface CreatePendingUserData {
  name: string;
  email: string;
  passwordHash: string;
}

export async function createPendingUser(
  data: CreatePendingUserData
): Promise<AppUser> {
  const result = await pool.query<AppUserRow>(
    `
      INSERT INTO app_users (
        name,
        email,
        password_hash
      )
      VALUES ($1, $2, $3)
      RETURNING
        id,
        name,
        email,
        status,
        created_at,
        updated_at,
        approved_at,
        approved_by
    `,
    [
      data.name.trim(),
      data.email.trim().toLowerCase(),
      data.passwordHash
    ]
  );

  return mapRow(result.rows[0]!);
}
export interface AppUserCredentials {
  user: AppUser;
  passwordHash: string;
}

export async function findUserByEmail(
  email: string
): Promise<AppUserCredentials | null> {
  const normalizedEmail = email.trim().toLowerCase();

  const result = await pool.query<
    AppUserRow & { password_hash: string }
  >(
    `
      SELECT
        id,
        name,
        email,
        password_hash,
        status,
        created_at,
        updated_at,
        approved_at,
        approved_by
      FROM app_users
      WHERE LOWER(email) = $1
      LIMIT 1
    `,
    [normalizedEmail]
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    user: mapRow(row),
    passwordHash: row.password_hash
  };
}
export async function findUserById(
  userId: number
): Promise<AppUser | null> {
  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    return null;
  }

  const result = await pool.query<AppUserRow>(
    `
      SELECT
        id,
        name,
        email,
        status,
        created_at,
        updated_at,
        approved_at,
        approved_by
      FROM app_users
      WHERE id = $1
      LIMIT 1
    `,
    [userId]
  );

  const row = result.rows[0];

  return row ? mapRow(row) : null;
}
export async function findPendingUsers(): Promise<AppUser[]> {
  const result = await pool.query<AppUserRow>(
    `
      SELECT
        id,
        name,
        email,
        status,
        created_at,
        updated_at,
        approved_at,
        approved_by
      FROM app_users
      WHERE status = $1
      ORDER BY created_at ASC, id ASC
    `,
    ["pending"]
  );

  return result.rows.map(mapRow);
}
export async function listRegisteredUsers(): Promise<AppUser[]> {
  const result = await pool.query<AppUserRow>(
    `
      SELECT
        id,
        name,
        email,
        status,
        created_at,
        updated_at,
        approved_at,
        approved_by
      FROM app_users
      ORDER BY created_at DESC, id DESC
    `
  );

  return result.rows.map(mapRow);
}
export async function approvePendingUser(
  userId: number,
  approvedBy: string
): Promise<AppUser | null> {
  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    throw new Error(
      "APROVACAO_BLOQUEADA: identificador invalido."
    );
  }

  const administrator = approvedBy.trim();

  if (
    administrator.length < 1 ||
    administrator.length > 180
  ) {
    throw new Error(
      "APROVACAO_BLOQUEADA: administrador invalido."
    );
  }

  const client = await pool.connect();
  let rollbackAttempted = false;
  let discardClient = false;

  try {
    await client.query("BEGIN");

    const result = await client.query<AppUserRow>(
      `
        UPDATE app_users
        SET
          status = 'approved',
          approved_at = NOW(),
          approved_by = $2,
          updated_at = NOW()
        WHERE id = $1
          AND status = 'pending'
        RETURNING
          id,
          name,
          email,
          status,
          created_at,
          updated_at,
          approved_at,
          approved_by
      `,
      [userId, administrator]
    );

    const row = result.rows[0];

    if (!row) {
      rollbackAttempted = true;

      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        discardClient = true;
        throw rollbackError;
      }

      return null;
    }

    await client.query(
      `
        INSERT INTO app_user_audit (
          user_id,
          action,
          previous_status,
          new_status,
          performed_by
        )
        VALUES ($1, $2, $3, $4, $5)
      `,
      [
        userId,
        "approved",
        "pending",
        "approved",
        administrator
      ]
    );

    try {
      await client.query("COMMIT");
    } catch (commitError) {
      discardClient = true;
      rollbackAttempted = true;

      console.error(
        "APROVACAO_COMMIT_FALHOU",
        commitError
      );

      throw commitError;
    }

    return mapRow(row);
  } catch (error) {
    if (!rollbackAttempted) {
      rollbackAttempted = true;

      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        discardClient = true;

        console.error(
          "APROVACAO_ROLLBACK_FALHOU",
          rollbackError
        );
      }
    }

    throw error;
  } finally {
    client.release(discardClient);
  }
}
export async function rejectPendingUser(
  userId: number,
  rejectedBy: string
): Promise<AppUser | null> {
  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    throw new Error(
      "REJEICAO_BLOQUEADA: identificador invalido."
    );
  }

  const administrator = rejectedBy.trim();

  if (
    administrator.length < 1 ||
    administrator.length > 180
  ) {
    throw new Error(
      "REJEICAO_BLOQUEADA: administrador invalido."
    );
  }

  const client = await pool.connect();
  let rollbackAttempted = false;
  let discardClient = false;

  try {
    await client.query("BEGIN");

    const result = await client.query<AppUserRow>(
      `
        UPDATE app_users
        SET
          status = 'rejected',
          approved_at = NULL,
          approved_by = $2,
          updated_at = NOW()
        WHERE id = $1
          AND status = 'pending'
        RETURNING
          id,
          name,
          email,
          status,
          created_at,
          updated_at,
          approved_at,
          approved_by
      `,
      [userId, administrator]
    );

    const row = result.rows[0];

    if (!row) {
      rollbackAttempted = true;

      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        discardClient = true;
        throw rollbackError;
      }

      return null;
    }

    await client.query(
      `
        INSERT INTO app_user_audit (
          user_id,
          action,
          previous_status,
          new_status,
          performed_by
        )
        VALUES ($1, $2, $3, $4, $5)
      `,
      [
        userId,
        "rejected",
        "pending",
        "rejected",
        administrator
      ]
    );

    try {
      await client.query("COMMIT");
    } catch (commitError) {
      discardClient = true;
      rollbackAttempted = true;

      console.error(
        "REJEICAO_COMMIT_FALHOU",
        commitError
      );

      throw commitError;
    }

    return mapRow(row);
  } catch (error) {
    if (!rollbackAttempted) {
      rollbackAttempted = true;

      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        discardClient = true;

        console.error(
          "REJEICAO_ROLLBACK_FALHOU",
          rollbackError
        );
      }
    }

    throw error;
  } finally {
    client.release(discardClient);
  }
}
export async function suspendApprovedUser(
  userId: number,
  suspendedBy: string
): Promise<AppUser | null> {
  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    throw new Error(
      "SUSPENSAO_BLOQUEADA: identificador invalido."
    );
  }

  const administrator = suspendedBy.trim();

  if (
    administrator.length < 1 ||
    administrator.length > 180
  ) {
    throw new Error(
      "SUSPENSAO_BLOQUEADA: administrador invalido."
    );
  }

  const client = await pool.connect();
  let rollbackAttempted = false;
  let discardClient = false;

  try {
    await client.query("BEGIN");

    const result = await client.query<AppUserRow>(
      `
        UPDATE app_users
        SET
          status = 'suspended',
          updated_at = NOW()
        WHERE id = $1
          AND status = 'approved'
        RETURNING
          id,
          name,
          email,
          status,
          created_at,
          updated_at,
          approved_at,
          approved_by
      `,
      [userId]
    );

    const row = result.rows[0];

    if (!row) {
      rollbackAttempted = true;

      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        discardClient = true;
        throw rollbackError;
      }

      return null;
    }

    await client.query(
      `
        INSERT INTO app_user_audit (
          user_id,
          action,
          previous_status,
          new_status,
          performed_by
        )
        VALUES ($1, $2, $3, $4, $5)
      `,
      [
        userId,
        "suspended",
        "approved",
        "suspended",
        administrator
      ]
    );

    try {
      await client.query("COMMIT");
    } catch (commitError) {
      discardClient = true;
      rollbackAttempted = true;

      console.error(
        "SUSPENSAO_COMMIT_FALHOU",
        commitError
      );

      throw commitError;
    }

    return mapRow(row);
  } catch (error) {
    if (!rollbackAttempted) {
      rollbackAttempted = true;

      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        discardClient = true;

        console.error(
          "SUSPENSAO_ROLLBACK_FALHOU",
          rollbackError
        );
      }
    }

    throw error;
  } finally {
    client.release(discardClient);
  }
}
export interface UserRegistrationStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  suspended: number;
  last7Days: number;
  last30Days: number;
}

export async function getUserRegistrationStats():
  Promise<UserRegistrationStats> {

  const result = await pool.query(`
    SELECT
      COUNT(*)::int AS total,

      COUNT(*) FILTER (
        WHERE status = 'pending'
      )::int AS pending,

      COUNT(*) FILTER (
        WHERE status = 'approved'
      )::int AS approved,

      COUNT(*) FILTER (
        WHERE status = 'rejected'
      )::int AS rejected,

      COUNT(*) FILTER (
        WHERE status = 'suspended'
      )::int AS suspended,

      COUNT(*) FILTER (
        WHERE created_at >= NOW() - INTERVAL '7 days'
      )::int AS "last7Days",

      COUNT(*) FILTER (
        WHERE created_at >= NOW() - INTERVAL '30 days'
      )::int AS "last30Days"

    FROM app_users
  `);

  return result.rows[0];
}
export interface AppUserAuditEntry {
  id: number;
  userId: number;
  userName: string;
  action: string;
  previousStatus: string | null;
  newStatus: string | null;
  performedBy: string;
  performedAt: Date;
}

export async function listUserAuditHistory(
  limit = 50
): Promise<AppUserAuditEntry[]> {
  const safeLimit = Math.min(
    Math.max(Math.trunc(limit), 1),
    100
  );

  const result = await pool.query(
    `
SELECT
  a.id,
  a.user_id AS "userId",
  u.name AS "userName",
  a.action,
  a.previous_status AS "previousStatus",
        a.new_status AS "newStatus",
        a.performed_by AS "performedBy",
        a.performed_at AS "performedAt"
      FROM app_user_audit a
      INNER JOIN app_users u
        ON u.id = a.user_id
      ORDER BY a.performed_at DESC, a.id DESC
      LIMIT $1
    `,
    [safeLimit]
  );

  return result.rows.map(row => ({
    ...row,
    id: Number(row.id),
    userId: Number(row.userId)
  })) as AppUserAuditEntry[];
}
