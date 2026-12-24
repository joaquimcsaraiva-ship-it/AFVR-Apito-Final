import type { Request, Response } from "express";

const mockRegisterUser = jest.fn();
const mockLoginUser = jest.fn();
const mockCreateUserToken = jest.fn();

jest.mock("../../src/services/app-user.service", () => {
  const actual = jest.requireActual(
    "../../src/services/app-user.service"
  );

  return {
    ...actual,
    registerUser: mockRegisterUser,
    loginUser: mockLoginUser
  };
});
jest.mock("../../src/services/app-user-session.service", () => {
  const actual = jest.requireActual(
    "../../src/services/app-user-session.service"
  );

  return {
    ...actual,
    createUserToken: mockCreateUserToken
  };
});
import {
  register,
  login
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
  it("permite login de utilizador aprovado", async () => {
    const approvedUser = {
      id: 123,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "approved"
    };

    mockLoginUser.mockResolvedValue(approvedUser);
    mockCreateUserToken.mockReturnValue("token-ficticio");

    const req = {
      body: {
        email: "teste@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      },
      secure: true
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      setHeader: jest.fn()
    } as unknown as Response;

    await login(req, res);

    expect(mockLoginUser).toHaveBeenCalledWith(req.body);
    expect(mockCreateUserToken).toHaveBeenCalledWith(123);

    expect(res.setHeader).toHaveBeenCalledWith(
      "Set-Cookie",
      expect.stringContaining("afvr_user=token-ficticio")
    );

    expect(res.json).toHaveBeenCalledWith({
      authenticated: true,
      user: approvedUser
    });
  });
  it("rejeita login com credenciais invalidas ou conta nao aprovada", async () => {
    mockLoginUser.mockResolvedValue(null);

    const req = {
      body: {
        email: "teste@exemplo.invalid",
        password: "PalavraPasseErrada123!"
      },
      secure: true
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      setHeader: jest.fn()
    } as unknown as Response;

    await login(req, res);

    expect(mockLoginUser).toHaveBeenCalledWith(req.body);

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      message: "Credenciais invalidas ou conta nao aprovada."
    });

    expect(mockCreateUserToken).not.toHaveBeenCalled();
    expect(res.setHeader).not.toHaveBeenCalled();
  });
  it("devolve 500 quando ocorre um erro interno no login", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockLoginUser.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {
        body: {
          email: "teste@exemplo.invalid",
          password: "PalavraPasseSegura123!"
        },
        secure: true
      } as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
        setHeader: jest.fn()
      } as unknown as Response;

      await login(req, res);

      expect(res.status).toHaveBeenCalledWith(500);

      expect(res.json).toHaveBeenCalledWith({
        message: "Nao foi possivel iniciar sessao."
      });

      expect(mockCreateUserToken).not.toHaveBeenCalled();
      expect(res.setHeader).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });
});