const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import {
  getPlayerProfileByFpfId,
  listPlayerMatchAppearances
} from "../../src/repositories/player-profile.repository";

describe("player-profile.repository", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rejeita identificadores FPF invalidos", async () => {
    expect(await getPlayerProfileByFpfId(0)).toBeNull();
    expect(await getPlayerProfileByFpfId(-1)).toBeNull();
    expect(await getPlayerProfileByFpfId(1.5)).toBeNull();
    expect(await getPlayerProfileByFpfId(NaN)).toBeNull();

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("devolve null quando o perfil nao existe", async () => {
    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    const result = await getPlayerProfileByFpfId(4534238);

    expect(result).toBeNull();
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("devolve perfil sem fotografia", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: "1",
        fpfPlayerId: "4534238",
        displayName: "Daniel Pereira",
        photoUrl: null
      }]
    });

    const result = await getPlayerProfileByFpfId(4534238);

    expect(result).toEqual({
      id: 1,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira",
      photoUrl: null
    });
  });

  it("nao disponibiliza fotografias na API publica", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: "1",
        fpfPlayerId: "4534238",
        displayName: "Daniel Pereira",
        photoUrl: null
      }]
    });

    const result = await getPlayerProfileByFpfId(4534238);

    expect(result?.photoUrl).toBeNull();

    const sql = mockQuery.mock.calls[0][0];

    expect(sql).toContain('NULL::text AS "photoUrl"');

    expect(sql).not.toContain("THEN photo_url");
  });

  it("utiliza consulta parametrizada", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    await getPlayerProfileByFpfId(4534238);

    expect(mockQuery.mock.calls[0][1]).toEqual([
      4534238
    ]);
  });
});
describe("listPlayerMatchAppearances", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rejeita identificadores FPF invalidos", async () => {
    expect(await listPlayerMatchAppearances(0)).toEqual([]);
    expect(await listPlayerMatchAppearances(-1)).toEqual([]);
    expect(await listPlayerMatchAppearances(NaN)).toEqual([]);

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("devolve lista vazia sem participacoes", async () => {
    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0
    });

    const result = await listPlayerMatchAppearances(4534238);

    expect(result).toEqual([]);
  });

  it("devolve participacoes com dados corretos", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        matchId: "322",
competitionId: "6",
competitionName: "Campeonato Distrital da Divisão de Honra SONORGAS",
        playedAt: new Date("2026-09-06T00:00:00.000Z"),
        homeTeam: "Sc Mesão Frio",
        awayTeam: "Juv. Pedras Salgadas Adrc",
        team: "home",
        role: "starter",
        shirtNumber: 2,
        status: "played"
      }]
    });

    const result = await listPlayerMatchAppearances(4534238);

    expect(result).toHaveLength(1);
    expect(result[0].matchId).toBe(322);
expect(result[0].competitionId).toBe(6);

expect(result[0].competitionName).toBe(
  "Campeonato Distrital da Divisão de Honra SONORGAS"
);
    expect(result[0].team).toBe("home");
    expect(result[0].clubName).toBe("Sc Mesão Frio");
    expect(result[0].role).toBe("starter");
    expect(result[0].shirtNumber).toBe(2);
  });
it("identifica o clube do jogador visitante", async () => {
  mockQuery.mockResolvedValue({
    rows: [{
      matchId: "322",
      playedAt: new Date("2026-09-06T00:00:00.000Z"),
      homeTeam: "Sc Mesão Frio",
      awayTeam: "Juv. Pedras Salgadas Adrc",
      team: "away",
      role: "starter",
      shirtNumber: 20,
      status: "played"
    }]
  });

  const result = await listPlayerMatchAppearances(4499320);

  expect(result).toHaveLength(1);
  expect(result[0].clubName).toBe(
    "Juv. Pedras Salgadas Adrc"
  );
  expect(result[0].team).toBe("away");
});
  it("ordena jogos por data descendente", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    await listPlayerMatchAppearances(4534238);

    const sql = mockQuery.mock.calls[0][0];

    expect(sql).toContain(
      "m.played_at DESC NULLS LAST"
    );

    expect(sql).toContain("m.id DESC");
  });

  it("utiliza consulta parametrizada", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    await listPlayerMatchAppearances(4534238);

    expect(mockQuery.mock.calls[0][1]).toEqual([
      4534238
    ]);
  });
});