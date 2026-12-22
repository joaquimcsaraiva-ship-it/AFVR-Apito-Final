import {
  calculatePlayerRanking
} from "../../src/services/player-ranking.service";

import type {
  FpfMatchDetail,
  FpfMatchEvent
} from "../../src/services/fpf-match-detail-parser.service";

const createEvent = (
  overrides: Partial<FpfMatchEvent>
): FpfMatchEvent => ({
  type: "goal",
  period: "second_half",
  minute: 70,
  addedTime: null,
  minuteLabel: "70",
  playerName: null,
  playerInName: null,
  playerOutName: null,
  homeScore: null,
  awayScore: null,
  rawEventType: null,
  ...overrides
});

const createDetail = (
  events: FpfMatchEvent[]
): FpfMatchDetail => ({
  homeTeam: "Equipa A",
  awayTeam: "Equipa B",
  homeFpfClubId: 10,
  awayFpfClubId: 20,
  homeScore: null,
  awayScore: null,
  playedAtText: null,
  venue: null,
  players: [
    {
      fpfPlayerId: 101,
      team: "home",
      role: "starter",
      shirtNumber: 9,
      name: "Jogador A"
    },
    {
      fpfPlayerId: 102,
      team: "away",
      role: "starter",
      shirtNumber: 10,
      name: "Jogador B"
    }
  ],
  events
});

describe("player-ranking.service", () => {
  test("acumula golos e cartoes em varios jogos", () => {
    const result = calculatePlayerRanking([
      {
        matchId: 1,
        detail: createDetail([
          createEvent({
            playerName: "Jogador A",
            minute: 15,
            minuteLabel: "15"
          }),
          createEvent({
            type: "yellow_card",
            playerName: "Jogador A"
          })
        ])
      },
      {
        matchId: 2,
        detail: createDetail([
          createEvent({
            playerName: "Jogador A",
            minute: 70,
            minuteLabel: "70"
          }),
          createEvent({
            playerName: "Jogador B",
            minute: 80,
            minuteLabel: "80"
          })
        ])
      }
    ]);

    expect(result.matchesAnalyzed).toBe(2);

    expect(result.rankings[0]).toMatchObject({
      playerId: 101,
      playerName: "Jogador A",
      teamName: "Equipa A",
      goals: 2,
      yellowCards: 1,
      matchesAnalyzed: 2,
      goalMinutes: ["15", "70"]
    });

    expect(result.rankings[1]).toMatchObject({
      playerId: 102,
      goals: 1
    });
  });

  test("nao mistura jogadores com identificadores diferentes", () => {
    const detail = createDetail([
      createEvent({
        playerName: "Jogador A"
      })
    ]);

    detail.players.push({
      fpfPlayerId: 999,
      team: "away",
      role: "substitute",
      shirtNumber: 20,
      name: "Jogador A"
    });

    const result = calculatePlayerRanking([
      { matchId: 1, detail }
    ]);

    expect(result.unresolvedEvents).toBe(1);

    expect(
      result.rankings.filter(
        player => player.playerName === "Jogador A"
      )
    ).toHaveLength(2);
  });

  test("contabiliza acontecimentos nao resolvidos", () => {
    const result = calculatePlayerRanking([
      {
        matchId: 1,
        detail: createDetail([
          createEvent({
            playerName: "Jogador Desconhecido"
          })
        ])
      }
    ]);

    expect(result.unresolvedEvents).toBe(1);
  });

  test("devolve ranking vazio sem jogos", () => {
    const result = calculatePlayerRanking([]);

    expect(result.matchesAnalyzed).toBe(0);
    expect(result.rankings).toEqual([]);
    expect(result.unresolvedEvents).toBe(0);
  });
  test("nao contabiliza duas vezes a mesma ficha", () => {
    const detail = createDetail([
      createEvent({
        type: "goal",
        playerName: "Jogador A",
        minute: 15,
        minuteLabel: "15"
      }),
      createEvent({
        type: "yellow_card",
        playerName: "Jogador A",
        minute: 30,
        minuteLabel: "30"
      })
    ]);

    const result = calculatePlayerRanking([
      { matchId: 100, detail },
      { matchId: 100, detail }
    ]);

    expect(result.matchesAnalyzed).toBe(1);

    const player = result.rankings.find(
      (entry) => entry.playerId === 101
    );

    expect(player).toMatchObject({
      goals: 1,
      yellowCards: 1,
      matchesAnalyzed: 1,
      goalMinutes: ["15"]
    });
  });
});