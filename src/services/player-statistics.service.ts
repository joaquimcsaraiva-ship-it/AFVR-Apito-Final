import type {
  FpfMatchDetail,
  FpfMatchEvent,
  FpfMatchPlayer
} from "./fpf-match-detail-parser.service";

export interface PlayerStatistics {
  playerId: number | null;
  playerName: string;
  team: "home" | "away";
  goals: number;
  yellowCards: number;
  redCards: number;
  goalMinutes: string[];
}

export interface PlayerStatisticsResult {
  players: PlayerStatistics[];
  unresolvedEvents: FpfMatchEvent[];
}

export function calculatePlayerStatistics(
  detail: FpfMatchDetail
): PlayerStatisticsResult {
  const players: PlayerStatistics[] = [];
  const unresolvedEvents: FpfMatchEvent[] = [];

  for (const player of detail.players) {
    players.push({
      playerId: player.fpfPlayerId,
      playerName: player.name,
      team: player.team,
      goals: 0,
      yellowCards: 0,
      redCards: 0,
      goalMinutes: []
    });
  }

  const findPlayer = (
    name: string | null
  ): PlayerStatistics | null => {
    if (!name) return null;

    const matches = players.filter(
      (player) => player.playerName === name
    );

    return matches.length === 1
      ? matches[0]!
      : null;
  };

  for (const event of detail.events) {
    if (
      event.type !== "goal" &&
      event.type !== "yellow_card" &&
      event.type !== "red_card"
    ) {
      continue;
    }

    const player = findPlayer(event.playerName);

    if (!player) {
      unresolvedEvents.push(event);
      continue;
    }

    if (event.type === "goal") {
      player.goals++;

      player.goalMinutes.push(
        event.minuteLabel ??
        String(event.minute ?? "?")
      );
    }

    if (event.type === "yellow_card") {
      player.yellowCards++;
    }

    if (event.type === "red_card") {
      player.redCards++;
    }
  }

  return {
    players,
    unresolvedEvents
  };
}
