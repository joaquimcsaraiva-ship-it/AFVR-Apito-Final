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
export interface MatchDetails {
  matchId: number;
  players: FpfMatchPlayer[];
  events: FpfMatchEvent[];
}

export async function getMatchDetails(
  matchId: number
): Promise<MatchDetails> {
  const playersResult = await pool.query(
    `
      SELECT
        fpf_player_id,
        team,
        role,
        shirt_number,
        name
      FROM match_players
      WHERE match_id = $1
      ORDER BY
        CASE team WHEN 'home' THEN 0 ELSE 1 END,
        CASE role WHEN 'starter' THEN 0 ELSE 1 END,
        shirt_number NULLS LAST,
        id
    `,
    [matchId]
  );

  const eventsResult = await pool.query(
    `
      SELECT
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
      FROM match_events
      WHERE match_id = $1
      ORDER BY
        CASE period
          WHEN 'first_half' THEN 0
          WHEN 'second_half' THEN 1
          ELSE 2
        END,
        minute NULLS LAST,
        added_time NULLS FIRST,
        id
    `,
    [matchId]
  );

  return {
    matchId,
    players: playersResult.rows.map((row) => ({
      fpfPlayerId: row.fpf_player_id,
      team: row.team,
      role: row.role,
      shirtNumber: row.shirt_number,
      name: row.name
    })),
    events: eventsResult.rows.map((row) => ({
      type: row.event_type,
      period: row.period,
      minute: row.minute,
      addedTime: row.added_time,
      minuteLabel: row.minute_label,
      playerName: row.player_name,
      playerInName: row.player_in_name,
      playerOutName: row.player_out_name,
      homeScore: row.home_score,
      awayScore: row.away_score,
      rawEventType: row.raw_event_type
    }))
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
    const existingEvents = await client.query<{
      events: string;
    }>(
      `
        SELECT COUNT(*) AS events
        FROM match_events
        WHERE match_id = $1
      `,
      [matchId]
    );

    const existingEventCount =
      Number(existingEvents.rows[0]?.events ?? 0);

    if (
      existingEventCount > 0 &&
      detail.events.length < existingEventCount
    ) {
      throw new Error(
        "Ficha FPF incompleta: acontecimentos existentes seriam eliminados."
      );
    }
    const existingPlayers = await client.query<{
      players: string;
    }>(
      `
        SELECT COUNT(*) AS players
        FROM match_players
        WHERE match_id = $1
      `,
      [matchId]
    );

    const existingPlayerCount =
      Number(existingPlayers.rows[0]?.players ?? 0);

    if (
      existingPlayerCount > 0 &&
      detail.players.length < existingPlayerCount
    ) {
      throw new Error(
        "Ficha FPF incompleta: jogadores existentes seriam eliminados."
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

export async function listMatchIdsWithDetailsByCompetition(
  competitionId: number
): Promise<number[]> {
  if (
    !Number.isSafeInteger(competitionId) ||
    competitionId <= 0
  ) {
    throw new Error("Identificador de competição inválido.");
  }

  const result = await pool.query<{ id: string | number }>(
    `
      SELECT m.id
      FROM matches m
      WHERE m.competition_id = $1
        AND m.status = 'played'
        AND (
          EXISTS (
            SELECT 1
            FROM match_players p
            WHERE p.match_id = m.id
          )
          OR EXISTS (
            SELECT 1
            FROM match_events e
            WHERE e.match_id = m.id
          )
        )
      ORDER BY m.id
    `,
    [competitionId]
  );

  return result.rows.map((row) => Number(row.id));
}