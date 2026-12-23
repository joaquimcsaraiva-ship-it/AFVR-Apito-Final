import type { Request, Response } from "express";

const mockRegisterUser = jest.fn();

jest.mock("../../src/services/app-user.service", () => {
  const actual = jest.requireActual(
    "../../src/services/app-user.service"
  );

  return {
    ...actual,
    registerUser: mockRegisterUser
  };
});

import {
  register
} from "../../src/controllers/app-user.controller";

describe("app-user.controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("regista um utilizador com estado pendente", async () => {
    const pendingUser = {
      id: 1,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "pending"
    };

    mockRegisterUser.mockResolvedValue(pendingUser);

    const req = {
      body: {
        name: "Utilizador Teste",
        email: "teste@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await register(req, res);

    expect(mockRegisterUser).toHaveBeenCalledWith(req.body);

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith({
      message: "Registo recebido. Aguarde aprovação administrativa.",
      user: pendingUser
    });
  });
  it("devolve 400 quando os dados sao invalidos", async () => {
    const { UserRegistrationError } = jest.requireActual(
      "../../src/services/app-user.service"
    );

    mockRegisterUser.mockRejectedValue(
      new UserRegistrationError(
        "O nome deve ter entre 2 e 180 caracteres."
      )
    );

    const req = {
      body: {
        name: "A",
        email: "teste@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: "O nome deve ter entre 2 e 180 caracteres."
    });
  });
  it("devolve 500 quando ocorre um erro interno", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockRegisterUser.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {
        body: {
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          password: "PalavraPasseSegura123!"
        }
      } as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await register(req, res);

      expect(res.status).toHaveBeenCalledWith(500);

      expect(res.json).toHaveBeenCalledWith({
        message: "Não foi possível concluir o registo."
      });

      expect(res.json).not.toHaveBeenCalledWith(
        expect.objectContaining({
          message: "database unavailable"
        })
      );
    } finally {
      consoleError.mockRestore();
    }
  });
});