import type {
  FpfMatchDetail
} from "./fpf-match-detail-parser.service";

import {
  calculatePlayerStatistics
} from "./player-statistics.service";

export interface PlayerRankingMatch {
  matchId: number;
  detail: FpfMatchDetail;
}

export interface PlayerRankingEntry {
  playerId: number;
  playerName: string;
  teamName: string;
  goals: number;
  yellowCards: number;
  redCards: number;
  matchesAnalyzed: number;
  goalMinutes: string[];
}

export interface PlayerRankingResult {
  matchesAnalyzed: number;
  unresolvedEvents: number;
  rankings: PlayerRankingEntry[];
}

export function calculatePlayerRanking(
  matches: PlayerRankingMatch[]
): PlayerRankingResult {
  const rankings =
    new Map<string, PlayerRankingEntry>();

  let unresolvedEvents = 0;

  const processedMatchIds = new Set<number>();

  for (const match of matches) {
    if (processedMatchIds.has(match.matchId)) {
      continue;
    }

    processedMatchIds.add(match.matchId);
    const statistics =
      calculatePlayerStatistics(match.detail);

    unresolvedEvents +=
      statistics.unresolvedEvents.length;

    for (const player of statistics.players) {
      if (player.playerId === null) {
        continue;
      }

      const teamName =
        player.team === "home"
          ? match.detail.homeTeam
          : match.detail.awayTeam;

      if (!teamName) {
        continue;
      }

      const key = [
        player.playerId,
        teamName
      ].join("|");

      let entry = rankings.get(key);

      if (!entry) {
        entry = {
          playerId: player.playerId,
          playerName: player.playerName,
          teamName,
          goals: 0,
          yellowCards: 0,
          redCards: 0,
          matchesAnalyzed: 0,
          goalMinutes: []
        };

        rankings.set(key, entry);
      }

      entry.goals += player.goals;
      entry.yellowCards += player.yellowCards;
      entry.redCards += player.redCards;
      entry.matchesAnalyzed++;
      entry.goalMinutes.push(
        ...player.goalMinutes
      );
    }
  }

  return {
    matchesAnalyzed: processedMatchIds.size,
    unresolvedEvents,
    rankings: [...rankings.values()]
      .sort((a, b) =>
        b.goals - a.goals ||
        a.playerName.localeCompare(
          b.playerName,
          "pt"
        )
      )
  };
}