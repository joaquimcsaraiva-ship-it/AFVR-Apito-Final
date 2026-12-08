import pool from "../config/database";

const FPF_SYNC_LOCK_KEY = 236106;

export interface FpfSyncLock {
  release: () => Promise<void>;
}

export async function tryAcquireFpfSyncLock():
Promise<FpfSyncLock | null> {
  const client = await pool.connect();

  try {
    const result = await client.query<{
      acquired: boolean;
    }>(
      "SELECT pg_try_advisory_lock($1) AS acquired",
      [FPF_SYNC_LOCK_KEY]
    );

    if (!result.rows[0]?.acquired) {
      client.release();
      return null;
    }

    let released = false;

    return {
      release: async (): Promise<void> => {
        if (released) {
          return;
        }

        released = true;

        try {
          await client.query(
            "SELECT pg_advisory_unlock($1)",
            [FPF_SYNC_LOCK_KEY]
          );
        } finally {
          client.release();
        }
      }
    };
  } catch (error) {
    client.release();
    throw error;
  }
}