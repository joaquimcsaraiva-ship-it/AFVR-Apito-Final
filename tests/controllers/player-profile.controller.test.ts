import type { Request, Response } from "express";

const mockGetPlayerProfileByFpfId = jest.fn();
const mockListPlayerMatchAppearances = jest.fn();
const mockListTeamPlayers = jest.fn();

jest.mock(
  "../../src/repositories/player-profile.repository",
  () => ({
    getPlayerProfileByFpfId: (
      id: number
    ) => mockGetPlayerProfileByFpfId(id),

    listPlayerMatchAppearances: (
      id: number
    ) => mockListPlayerMatchAppearances(id),

    listTeamPlayers: (
      name: string
    ) => mockListTeamPlayers(name)
  })
);
import {
  getPublicPlayerProfile,
  getPublicTeamPlayers
} from "../../src/controllers/player-profile.controller";

describe("player-profile.controller", () => {
  let req: Request;
  let res: Response;

  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;

  beforeEach(() => {
    jest.resetAllMocks();
mockListPlayerMatchAppearances.mockResolvedValue([]);

    statusMock = jest.fn();
    jsonMock = jest.fn();

    res = {
      status: statusMock,
      json: jsonMock
    } as unknown as Response;

    statusMock.mockReturnValue(res);

    req = {
      params: {
        fpfPlayerId: "4534238"
      }
    } as unknown as Request;
  });

  it("rejeita identificador FPF invalido", async () => {
    req.params.fpfPlayerId = "invalido";

    await getPublicPlayerProfile(req, res);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(mockGetPlayerProfileByFpfId)
      .not.toHaveBeenCalled();
  });

  it("devolve 404 quando o perfil nao existe", async () => {
    mockGetPlayerProfileByFpfId.mockResolvedValue(null);

    await getPublicPlayerProfile(req, res);

    expect(statusMock).toHaveBeenCalledWith(404);

    expect(jsonMock).toHaveBeenCalledWith({
      message: "Perfil do jogador não encontrado."
    });
  });

  it("devolve o perfil quando existe", async () => {
    const profile = {
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira",
      photoUrl: null
    };

    mockGetPlayerProfileByFpfId.mockResolvedValue(
      profile
    );

    await getPublicPlayerProfile(req, res);

    expect(statusMock).toHaveBeenCalledWith(200);

expect(jsonMock).toHaveBeenCalledWith({
  ...profile,
  stats: {
    appearances: 0,
    starts: 0,
    substitutions: 0
  },
  competitions: [],
  appearances: []
});

    expect(mockGetPlayerProfileByFpfId)
      .toHaveBeenCalledWith(4534238);
  });
  it("calcula estatisticas das participacoes", async () => {
    const profile = {
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira",
      photoUrl: null
    };

const appearances = [
  {
    matchId: 322,
    competitionId: 6,
    competitionName: "Divisão de Honra SONORGAS",
    role: "starter"
  },
  {
    matchId: 323,
    competitionId: 6,
    competitionName: "Divisão de Honra SONORGAS",
    role: "starter"
  },
  {
    matchId: 324,
    competitionId: 7,
    competitionName: "Campeonato de Juniores A",
    role: "substitute"
  }
];

    mockGetPlayerProfileByFpfId.mockResolvedValue(profile);
    mockListPlayerMatchAppearances.mockResolvedValue(appearances);

    await getPublicPlayerProfile(req, res);

    expect(statusMock).toHaveBeenCalledWith(200);

    expect(jsonMock).toHaveBeenCalledWith({
      ...profile,
stats: {
  appearances: 3,
  starts: 2,
  substitutions: 1
},
competitions: [
  {
    competitionId: 6,
    competitionName: "Divisão de Honra SONORGAS",
    appearances: 2,
    starts: 2,
    substitutes: 0
  },
  {
    competitionId: 7,
    competitionName: "Campeonato de Juniores A",
    appearances: 1,
    starts: 0,
    substitutes: 1
  }
],
appearances
    });

    expect(mockListPlayerMatchAppearances)
      .toHaveBeenCalledWith(4534238);
  });
  it("devolve 503 quando a base de dados falha", async () => {
    mockGetPlayerProfileByFpfId.mockRejectedValue(
      new Error("Erro simulado")
    );

    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      await getPublicPlayerProfile(req, res);

      expect(statusMock).toHaveBeenCalledWith(503);

      expect(jsonMock).toHaveBeenCalledWith({
        message:
          "Não foi possível consultar o perfil do jogador."
      });
    } finally {
      consoleSpy.mockRestore();
    }
  });
});
describe("getPublicTeamPlayers", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("rejeita nome de equipa invalido", async () => {
    const req = {
      query: { name: "" }
    } as unknown as Request;

    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });

    const res = {
      status,
      json
    } as unknown as Response;

    await getPublicTeamPlayers(req, res);

    expect(status).toHaveBeenCalledWith(400);
    expect(mockListTeamPlayers).not.toHaveBeenCalled();
  });

  it("devolve jogadores da equipa", async () => {
    const req = {
      query: { name: "Sc Mesao Frio" }
    } as unknown as Request;

    const players = [{
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira",
      shirtNumber: 2,
      appearances: 1,
      starts: 1,
      substitutes: 0,
      photoUrl: null
    }];

    mockListTeamPlayers.mockResolvedValue(players);

    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });

    const res = {
      status,
      json
    } as unknown as Response;

    await getPublicTeamPlayers(req, res);

    expect(status).toHaveBeenCalledWith(200);

    expect(json).toHaveBeenCalledWith({
      teamName: "Sc Mesao Frio",
      players,
      total: 1
    });
  });
});
describe("getPublicTeamPlayers - equipa sem jogadores", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("devolve lista vazia", async () => {
    const req = {
      query: { name: "Equipa Teste" }
    } as unknown as Request;

    mockListTeamPlayers.mockResolvedValue([]);

    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });

    const res = {
      status,
      json
    } as unknown as Response;

    await getPublicTeamPlayers(req, res);

    expect(status).toHaveBeenCalledWith(200);

    expect(json).toHaveBeenCalledWith({
      teamName: "Equipa Teste",
      players: [],
      total: 0
    });
  });
});
describe("getPublicTeamPlayers - erro de consulta", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("devolve 503 quando a consulta falha", async () => {
    const req = {
      query: { name: "Equipa Teste" }
    } as unknown as Request;

    mockListTeamPlayers.mockRejectedValue(
      new Error("Erro simulado")
    );

    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });

    const res = {
      status,
      json
    } as unknown as Response;

    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      await getPublicTeamPlayers(req, res);

      expect(status).toHaveBeenCalledWith(503);

      expect(json).toHaveBeenCalledWith({
        message:
          "Não foi possível consultar os jogadores da equipa."
      });
    } finally {
      consoleSpy.mockRestore();
    }
  });
});