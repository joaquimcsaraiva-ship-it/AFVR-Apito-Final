const mockCreatePendingUser = jest.fn();
const mockCreatePasswordHash = jest.fn();

jest.mock("../../src/repositories/app-user.repository", () => ({
  __esModule: true,
  createPendingUser: mockCreatePendingUser
}));

jest.mock("../../src/services/auth.service", () => ({
  __esModule: true,
  createPasswordHash: mockCreatePasswordHash
}));

import {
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
  });
});