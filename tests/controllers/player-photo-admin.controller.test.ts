import type { Request, Response } from "express";

const mockSearchPlayerProfiles = jest.fn();
const mockCreatePlayerPhotoAuthorization = jest.fn();
const mockListPlayerPhotoAuthorizations = jest.fn();

jest.mock(
  "../../src/repositories/player-photo-authorization.repository",
  () => ({
    createPlayerPhotoAuthorization: (
      input: unknown
    ) => mockCreatePlayerPhotoAuthorization(input),

    listPlayerPhotoAuthorizations: (
      fpfPlayerId: number
    ) => mockListPlayerPhotoAuthorizations(fpfPlayerId)
  })
);
jest.mock(
  "../../src/repositories/player-profile.repository",
  () => ({
    searchPlayerProfiles: (term: string) =>
      mockSearchPlayerProfiles(term)
  })
);
import {
  searchAdminPlayerProfiles,
  registerPlayerPhotoAuthorization
} from "../../src/controllers/player-photo-admin.controller";

describe("player-photo-admin.controller", () => {
  let req: Request;
  let res: Response;

  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;

  beforeEach(() => {
    jest.resetAllMocks();

    jsonMock = jest.fn();
    statusMock = jest.fn();

    res = {
      status: statusMock,
      json: jsonMock
    } as unknown as Response;

    statusMock.mockReturnValue(res);

    req = {
      query: {
        q: "Daniel"
      }
    } as unknown as Request;
  });

  it("rejeita pesquisa vazia", async () => {
    req.query.q = "   ";

    await searchAdminPlayerProfiles(req, res);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(mockSearchPlayerProfiles).not.toHaveBeenCalled();
  });

  it("devolve jogador encontrado", async () => {
    const players = [{
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira"
    }];

    mockSearchPlayerProfiles.mockResolvedValue(players);

    await searchAdminPlayerProfiles(req, res);

    expect(statusMock).toHaveBeenCalledWith(200);

    expect(jsonMock).toHaveBeenCalledWith({
      players,
      total: 1
    });

    expect(mockSearchPlayerProfiles)
      .toHaveBeenCalledWith("Daniel");
  });

  it("devolve lista vazia sem resultados", async () => {
    mockSearchPlayerProfiles.mockResolvedValue([]);

    await searchAdminPlayerProfiles(req, res);

    expect(statusMock).toHaveBeenCalledWith(200);

    expect(jsonMock).toHaveBeenCalledWith({
      players: [],
      total: 0
    });
  });

  it("devolve 503 quando a consulta falha", async () => {
    mockSearchPlayerProfiles.mockRejectedValue(
      new Error("Erro simulado")
    );

    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      await searchAdminPlayerProfiles(req, res);

      expect(statusMock).toHaveBeenCalledWith(503);

      expect(jsonMock).toHaveBeenCalledWith({
        message:
          "Não foi possível pesquisar os jogadores."
      });
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it("nao devolve dados fotograficos", async () => {
    mockSearchPlayerProfiles.mockResolvedValue([{
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira"
    }]);

    await searchAdminPlayerProfiles(req, res);

    const response = jsonMock.mock.calls[0][0];
    const player = response.players[0];

    expect(player).not.toHaveProperty("photoUrl");
    expect(player).not.toHaveProperty("photoAuthorized");
    expect(player).not.toHaveProperty("photoSource");
  });
  it("regista autorizacao com SHA-256 valido", async () => {
    const photoSha256 = "a".repeat(64);

    req.body = {
      fpfPlayerId: 4534238,
      photoSource: "FPF",
      photoSha256,
      evidenceReference: "TEST-EVIDENCE",
      authorizedBy: "Test Admin",
      authorizationScope: "armazenamento"
    };

    const authorization = {
      id: 1,
      ...req.body,
      status: "pending"
    };

    mockCreatePlayerPhotoAuthorization.mockResolvedValue(
      authorization
    );

    await registerPlayerPhotoAuthorization(req, res);

    expect(mockCreatePlayerPhotoAuthorization)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          fpfPlayerId: 4534238,
          photoSource: "FPF",
          photoSha256
        })
      );

    expect(statusMock).toHaveBeenCalledWith(201);
  });
  it("rejeita autorizacao com SHA-256 invalido", async () => {
    req.body = {
      fpfPlayerId: 4534238,
      photoSource: "FPF",
      photoSha256: "hash-invalido",
      evidenceReference: "TEST-EVIDENCE",
      authorizedBy: "Test Admin",
      authorizationScope: "armazenamento"
    };

    await registerPlayerPhotoAuthorization(req, res);

    expect(statusMock).toHaveBeenCalledWith(400);

    expect(jsonMock).toHaveBeenCalledWith({
      message: "Hash SHA-256 da fotografia inválido."
    });

    expect(mockCreatePlayerPhotoAuthorization)
      .not.toHaveBeenCalled();
  });
});