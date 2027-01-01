import type { Request, Response } from "express";

const mockGetPlayerProfileByFpfId = jest.fn();

jest.mock(
  "../../src/repositories/player-profile.repository",
  () => ({
    getPlayerProfileByFpfId: (
      id: number
    ) => mockGetPlayerProfileByFpfId(id)
  })
);

import {
  getPublicPlayerProfile
} from "../../src/controllers/player-profile.controller";

describe("player-profile.controller", () => {
  let req: Request;
  let res: Response;

  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;

  beforeEach(() => {
    jest.resetAllMocks();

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

    expect(jsonMock).toHaveBeenCalledWith(profile);

    expect(mockGetPlayerProfileByFpfId)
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