const mockCreatePendingUser = jest.fn();
const mockFindUserByEmail = jest.fn();
const mockCreatePasswordHash = jest.fn();
const mockVerifyPassword = jest.fn();

jest.mock("../../src/repositories/app-user.repository", () => ({
  __esModule: true,
  createPendingUser: mockCreatePendingUser,
  findUserByEmail: mockFindUserByEmail
}));

jest.mock("../../src/services/auth.service", () => ({
  __esModule: true,
  createPasswordHash: mockCreatePasswordHash,
  verifyPassword: mockVerifyPassword
}));

import {
  loginUser,
  registerUser,
  validateRegistrationData,
  UserRegistrationError
} from "../../src/services/app-user.service";

describe("app-user.service - validacao do registo", () => {
  const validData = {
    name: "Utilizador Teste",
    email: "teste@exemplo.invalid",
    password: "PalavraPasseSegura123!"
  };

  it("aceita dados validos", () => {
    expect(
      validateRegistrationData(validData)
    ).toEqual(validData);
  });

  it("normaliza nome e email", () => {
    const result = validateRegistrationData({
      name: " Utilizador Teste ",
      email: " TESTE@EXEMPLO.INVALID ",
      password: validData.password
    });

    expect(result.name).toBe("Utilizador Teste");
    expect(result.email).toBe("teste@exemplo.invalid");
  });

  it("rejeita nomes demasiado curtos", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        name: "A"
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita nomes demasiado compridos", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        name: "A".repeat(181)
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita emails invalidos", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        email: "email-invalido"
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita palavras-passe curtas", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        password: "123456"
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita palavras-passe demasiado compridas", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        password: "A".repeat(201)
      })
    ).toThrow(UserRegistrationError);
  });
  describe("registerUser", () => {
    const pendingUser = {
      id: 1,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "pending",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      approvedAt: null,
      approvedBy: null
    };

    beforeEach(() => {
      jest.clearAllMocks();
      mockCreatePasswordHash.mockReturnValue(
        "scrypt:saltteste:hashteste"
      );
    });

    it("cria uma conta pendente com password protegida", async () => {
      mockCreatePendingUser.mockResolvedValue(pendingUser);

      const result = await registerUser({
        name: " Utilizador Teste ",
        email: " TESTE@EXEMPLO.INVALID ",
        password: "PalavraPasseSegura123!"
      });

      expect(mockCreatePasswordHash).toHaveBeenCalledWith(
        "PalavraPasseSegura123!"
      );

      expect(mockCreatePendingUser).toHaveBeenCalledWith({
        name: "Utilizador Teste",
        email: "teste@exemplo.invalid",
        passwordHash: "scrypt:saltteste:hashteste"
      });

      expect(result.status).toBe("pending");
    });

    it("nao devolve o hash da palavra-passe", async () => {
      mockCreatePendingUser.mockResolvedValue(pendingUser);

      const result = await registerUser({
        name: "Utilizador Teste",
        email: "teste@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      });

      expect(result).not.toHaveProperty("passwordHash");
      expect(result).not.toHaveProperty("password_hash");
    });

    it("rejeita dados invalidos antes de criar a conta", async () => {
      await expect(
        registerUser({
          name: "A",
          email: "email-invalido",
          password: "123"
        })
      ).rejects.toThrow(UserRegistrationError);

      expect(mockCreatePasswordHash).not.toHaveBeenCalled();
      expect(mockCreatePendingUser).not.toHaveBeenCalled();
    });

    it("bloqueia um estado inicial inesperado", async () => {
      mockCreatePendingUser.mockResolvedValue({
        ...pendingUser,
        status: "approved"
      });

      await expect(
        registerUser({
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          password: "PalavraPasseSegura123!"
        })
      ).rejects.toThrow(
        "REGISTO_BLOQUEADO: estado inicial inesperado."
      );
    });

    it("propaga erros do repositorio", async () => {
      mockCreatePendingUser.mockRejectedValue(
        new Error("database unavailable")
      );

      await expect(
        registerUser({
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          password: "PalavraPasseSegura123!"
        })
      ).rejects.toThrow("database unavailable");
    });
    it("identifica emails duplicados pelo indice correto", async () => {
      const duplicateError = Object.assign(
        new Error("duplicate key value"),
        {
          code: "23505",
          constraint: "idx_app_users_email_unique"
        }
      );

      mockCreatePendingUser.mockRejectedValue(duplicateError);

      await expect(
        registerUser({
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          password: "PalavraPasseSegura123!"
        })
      ).rejects.toThrow(
        "Este endereço de email já está registado."
      );
    });
    it("propaga erros de outras restricoes de unicidade", async () => {
      const databaseError = Object.assign(
        new Error("duplicate key value"),
        {
          code: "23505",
          constraint: "outra_restricao_unique"
        }
      );

      mockCreatePendingUser.mockRejectedValue(databaseError);

      await expect(
        registerUser({
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          password: "PalavraPasseSegura123!"
        })
      ).rejects.toBe(databaseError);
    });
    it("propaga erros PostgreSQL diferentes de 23505", async () => {
      const databaseError = Object.assign(
        new Error("database connection failed"),
        {
          code: "08006"
        }
      );

      mockCreatePendingUser.mockRejectedValue(databaseError);

      await expect(
        registerUser({
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          password: "PalavraPasseSegura123!"
        })
      ).rejects.toBe(databaseError);
    });
  });
  describe("loginUser", () => {
    const approvedUser = {
      id: 1,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "approved" as const,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      approvedAt: new Date("2026-01-02"),
      approvedBy: "admin-test"
    };

    beforeEach(() => {
      jest.clearAllMocks();

      mockFindUserByEmail.mockResolvedValue({
        user: approvedUser,
        passwordHash: "hash-ficticio"
      });

      mockVerifyPassword.mockReturnValue(true);
    });

    it("permite login de contas aprovadas", async () => {
      const result = await loginUser({
        email: " TESTE@EXEMPLO.INVALID ",
        password: "PalavraPasseSegura123!"
      });

      expect(result).toEqual(approvedUser);

      expect(mockFindUserByEmail).toHaveBeenCalledWith(
        "teste@exemplo.invalid"
      );

      expect(mockVerifyPassword).toHaveBeenCalledWith(
        "PalavraPasseSegura123!",
        "hash-ficticio"
      );
    });

    it.each([
      "pending",
      "rejected",
      "suspended"
    ])("bloqueia contas com estado %s", async (status) => {
      mockFindUserByEmail.mockResolvedValue({
        user: { ...approvedUser, status },
        passwordHash: "hash-ficticio"
      });

      const result = await loginUser({
        email: "teste@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      });

      expect(result).toBeNull();
    });

    it("rejeita palavras-passe incorretas", async () => {
      mockVerifyPassword.mockReturnValue(false);

      const result = await loginUser({
        email: "teste@exemplo.invalid",
        password: "PalavraPasseErrada123!"
      });

      expect(result).toBeNull();
    });

    it("rejeita utilizadores inexistentes", async () => {
      mockFindUserByEmail.mockResolvedValue(null);

      const result = await loginUser({
        email: "inexistente@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      });

      expect(result).toBeNull();
    });

    it("rejeita credenciais vazias", async () => {
      const result = await loginUser({
        email: "",
        password: ""
      });

      expect(result).toBeNull();
      expect(mockFindUserByEmail).not.toHaveBeenCalled();
    });

    it("nao devolve o hash da palavra-passe", async () => {
      const result = await loginUser({
        email: "teste@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      });

      expect(result).not.toHaveProperty("passwordHash");
      expect(result).not.toHaveProperty("password_hash");
    });
  });
});