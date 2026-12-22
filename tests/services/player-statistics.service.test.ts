import {
  calculatePlayerStatistics
} from "../../src/services/player-statistics.service";

import type {
  FpfMatchDetail,
  FpfMatchEvent
} from "../../src/services/fpf-match-detail-parser.service";

describe("player-statistics.service", () => {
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

  const createDetail = (): FpfMatchDetail => ({
    homeTeam: "Sc Mesão Frio",
    awayTeam: "Mondinense Fc",
    homeFpfClubId: null,
    awayFpfClubId: null,
    homeScore: 1,
    awayScore: 2,
    playedAtText: null,
    venue: null,
    players: [
      {
        fpfPlayerId: 101,
        team: "home",
        role: "starter",
        shirtNumber: 9,
        name: "Duarte Martins"
      },
      {
        fpfPlayerId: 102,
        team: "away",
        role: "starter",
        shirtNumber: 10,
        name: "Ruben Veloso"
      },
      {
        fpfPlayerId: 103,
        team: "away",
        role: "starter",
        shirtNumber: 11,
        name: "Joao Brizida"
      }
    ],
    events: [
      createEvent({
        type: "goal",
        minute: 11,
        minuteLabel: "11",
        playerName: "Duarte Martins"
      }),
      createEvent({
        type: "yellow_card",
        minute: 52,
        minuteLabel: "52",
        playerName: "Ruben Veloso"
      }),
      createEvent({
        type: "goal",
        minute: 89,
        minuteLabel: "89",
        playerName: "Ruben Veloso"
      }),
      createEvent({
        type: "goal",
        minute: 90,
        minuteLabel: "90",
        playerName: "Joao Brizida"
      })
    ]
  });

  test("calcula golos e cartoes dos jogadores", () => {
    const result =
      calculatePlayerStatistics(createDetail());

    expect(result.players).toHaveLength(3);

    expect(result.players[0]).toMatchObject({
      playerName: "Duarte Martins",
      team: "home",
      goals: 1,
      yellowCards: 0,
      goalMinutes: ["11"]
    });

    expect(result.players[1]).toMatchObject({
      playerName: "Ruben Veloso",
      team: "away",
      goals: 1,
      yellowCards: 1,
      goalMinutes: ["89"]
    });

    expect(result.players[2]).toMatchObject({
      playerName: "Joao Brizida",
      team: "away",
      goals: 1,
      goalMinutes: ["90"]
    });

    expect(result.unresolvedEvents).toHaveLength(0);
  });

  test("contabiliza cartoes vermelhos", () => {
    const detail = createDetail();

    detail.events.push(
      createEvent({
        type: "red_card",
        playerName: "Duarte Martins"
      })
    );

    const result =
      calculatePlayerStatistics(detail);

    expect(result.players[0]?.redCards).toBe(1);
  });

  test("nao atribui eventos a jogadores desconhecidos", () => {
    const detail = createDetail();

    detail.events.push(
      createEvent({
        type: "goal",
        playerName: "Jogador Desconhecido"
      })
    );

    const result =
      calculatePlayerStatistics(detail);

    expect(result.unresolvedEvents).toHaveLength(1);
  });

  test("nao atribui eventos com nomes repetidos", () => {
    const detail = createDetail();

    detail.players.push({
      fpfPlayerId: 999,
      team: "away",
      role: "substitute",
      shirtNumber: 20,
      name: "Duarte Martins"
    });

    const result =
      calculatePlayerStatistics(detail);

    expect(result.unresolvedEvents).toHaveLength(1);

    expect(
      result.players.filter(
        player => player.playerName === "Duarte Martins"
      ).every(player => player.goals === 0)
    ).toBe(true);
  });
});