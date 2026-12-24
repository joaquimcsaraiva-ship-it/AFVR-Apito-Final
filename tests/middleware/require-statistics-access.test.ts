import type {
  Request,
  Response,
  NextFunction
} from "express";

const mockIsValidAdminToken = jest.fn();
const mockReadAdminToken = jest.fn();
const mockVerifyUserToken = jest.fn();
const mockFindUserById = jest.fn();

jest.mock("../../src/services/auth.service", () => ({
  isValidAdminToken: mockIsValidAdminToken,
  readAdminToken: mockReadAdminToken
}));

jest.mock("../../src/services/app-user-session.service", () => ({
  USER_COOKIE: "afvr_user",
  verifyUserToken: mockVerifyUserToken
}));

jest.mock("../../src/repositories/app-user.repository", () => ({
  findUserById: mockFindUserById
}));

import {
  requireStatisticsAccess
} from "../../src/middleware/require-statistics-access";

describe("requireStatisticsAccess", () => {
  const next = jest.fn() as NextFunction;

  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("permite acesso administrativo autenticado", async () => {
    mockReadAdminToken.mockReturnValue("token-admin-ficticio");
    mockIsValidAdminToken.mockReturnValue(true);

    const req = {
      headers: {
        cookie: "afvr_admin=token-admin-ficticio"
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await requireStatisticsAccess(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(mockFindUserById).not.toHaveBeenCalled();
  });
  it("permite acesso a utilizador aprovado", async () => {
    mockReadAdminToken.mockReturnValue(null);
    mockVerifyUserToken.mockReturnValue(123);

    mockFindUserById.mockResolvedValue({
      id: 123,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "approved"
    });

    const req = {
      headers: {
        cookie: "afvr_user=token-utilizador-ficticio"
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await requireStatisticsAccess(req, res, next);

    expect(mockVerifyUserToken).toHaveBeenCalledWith(
      "token-utilizador-ficticio"
    );

    expect(mockFindUserById).toHaveBeenCalledWith(123);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
  it("bloqueia visitantes nao autenticados", async () => {
    mockReadAdminToken.mockReturnValue(null);

    const req = {
      headers: {}
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await requireStatisticsAccess(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      message: "Autenticacao necessaria para consultar estatisticas."
    });

    expect(next).not.toHaveBeenCalled();
    expect(mockFindUserById).not.toHaveBeenCalled();
  });
  it.each([
    "pending",
    "rejected",
    "suspended"
  ])("bloqueia utilizadores com estado %s", async (status) => {
    mockReadAdminToken.mockReturnValue(null);
    mockVerifyUserToken.mockReturnValue(123);

    mockFindUserById.mockResolvedValue({
      id: 123,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status
    });

    const req = {
      headers: {
        cookie: "afvr_user=token-utilizador-ficticio"
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await requireStatisticsAccess(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);

    expect(res.json).toHaveBeenCalledWith({
      message: "Acesso as estatisticas nao autorizado."
    });

    expect(next).not.toHaveBeenCalled();
  });
  it("rejeita sessoes de utilizador invalidas", async () => {
    mockReadAdminToken.mockReturnValue(null);
    mockVerifyUserToken.mockReturnValue(null);

    const req = {
      headers: {
        cookie: "afvr_user=token-invalido"
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await requireStatisticsAccess(req, res, next);

    expect(mockVerifyUserToken).toHaveBeenCalledWith(
      "token-invalido"
    );

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      message: "Sessao invalida ou expirada."
    });

    expect(mockFindUserById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });
  it("bloqueia acesso quando a consulta falha", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockReadAdminToken.mockReturnValue(null);
      mockVerifyUserToken.mockReturnValue(123);

      mockFindUserById.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {
        headers: {
          cookie: "afvr_user=token-utilizador-ficticio"
        }
      } as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await requireStatisticsAccess(req, res, next);

      expect(res.status).toHaveBeenCalledWith(503);

      expect(res.json).toHaveBeenCalledWith({
        message: "Nao foi possivel validar o acesso."
      });

      expect(next).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });
});