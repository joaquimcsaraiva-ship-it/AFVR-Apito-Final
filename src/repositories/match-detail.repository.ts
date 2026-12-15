import pool from "../config/database";

import type {
  FpfMatchDetail,
  FpfMatchEvent,
  FpfMatchPlayer
} from "../services/fpf-match-detail-parser.service";

export interface ReplaceMatchDetailsResult {
  matchId: number;
  playersSaved: number;
  eventsSaved: number;
}
export async function findMatchIdByFpfMatchId(
  fpfMatchId: number
): Promise<number | null> {
  const externalId = `fpf:${fpfMatchId}`;

  const result = await pool.query<{ id: number }>(
    `
      SELECT id
      FROM matches
      WHERE external_id = $1
      LIMIT 1
    `,
    [externalId]
  );

  if (!result.rowCount) {
    return null;
  }

  return Number(result.rows[0]!.id);
}
export interface MatchDetailCounts {
  players: number;
  events: number;
}

export async function getMatchDetailCounts(
  matchId: number
): Promise<MatchDetailCounts> {
  const result = await pool.query<{
    players: number | string;
    events: number | string;
  }>(
    `
      SELECT
        (
          SELECT COUNT(*)
          FROM match_players
          WHERE match_id = m.id
        ) AS players,
        (
          SELECT COUNT(*)
          FROM match_events
          WHERE match_id = m.id
        ) AS events
      FROM matches m
      WHERE m.id = $1
    `,
    [matchId]
  );

  if (!result.rowCount) {
    return {
      players: 0,
      events: 0
    };
  }

  return {
    players: Number(
      result.rows[0]!.players
    ),
    events: Number(
      result.rows[0]!.events
    )
  };
}
export async function replaceMatchDetails(
  matchId: number,
  detail: FpfMatchDetail
): Promise<ReplaceMatchDetailsResult> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingMatch = await client.query<{ id: number }>(
      `
        SELECT id
        FROM matches
        WHERE id = $1
        FOR UPDATE
      `,
      [matchId]
    );

    if (!existingMatch.rowCount) {
      throw new Error(
        `O jogo ${matchId} não existe.`
      );
    }
    await client.query(
      "DELETE FROM match_events WHERE match_id = $1",
      [matchId]
    );

    await client.query(
      "DELETE FROM match_players WHERE match_id = $1",
      [matchId]
    );
    let playersSaved = 0;

    for (const player of detail.players) {
      await client.query(
        `
          INSERT INTO match_players (
            match_id,
            fpf_player_id,
            team,
            role,
            shirt_number,
            name
          )
          VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [
          matchId,
          player.fpfPlayerId,
          player.team,
          player.role,
          player.shirtNumber,
          player.name
        ]
      );

      playersSaved += 1;
    }
    let eventsSaved = 0;

    for (const event of detail.events) {
      await client.query(
        `
          INSERT INTO match_events (
            match_id,
            event_type,
            period,
            minute,
            added_time,
            minute_label,
            player_name,
            player_in_name,
            player_out_name,
            home_score,
            away_score,
            raw_event_type
          )
          VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11, $12
          )
        `,
        [
          matchId,
          event.type,
          event.period,
          event.minute,
          event.addedTime,
          event.minuteLabel,
          event.playerName,
          event.playerInName,
          event.playerOutName,
          event.homeScore,
          event.awayScore,
          event.rawEventType
        ]
      );

      eventsSaved += 1;
    }
    await client.query("COMMIT");

    return {
      matchId,
      playersSaved,
      eventsSaved
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}