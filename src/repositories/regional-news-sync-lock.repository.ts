import pool from "../config/database";

const REGIONAL_NEWS_SYNC_LOCK_KEY = 236107;

export interface RegionalNewsSyncLock {
  release: () => Promise<void>;
}

export async function tryAcquireRegionalNewsSyncLock():
Promise<RegionalNewsSyncLock | null> {
  const client = await pool.connect();

  try {
    const result = await client.query<{
      acquired: boolean;
    }>(
      "SELECT pg_try_advisory_lock($1) AS acquired",
      [REGIONAL_NEWS_SYNC_LOCK_KEY]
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
            [REGIONAL_NEWS_SYNC_LOCK_KEY]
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