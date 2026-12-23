const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import * as repository from "../../src/repositories/app-user.repository";

describe("app-user.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const row = {
    id: 1,
    name: "Utilizador Teste",
    email: "teste@exemplo.invalid",
    status: "pending",
    created_at: new Date("2026-01-01"),
    updated_at: new Date("2026-01-01"),
    approved_at: null,
    approved_by: null
  };

  it("cria uma conta pendente", async () => {
    mockQuery.mockResolvedValue({
      rows: [row]
    });

    const result = await repository.createPendingUser({
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      passwordHash: "hash-ficticio"
    });

    expect(result.status).toBe("pending");
    expect(result.email).toBe("teste@exemplo.invalid");
  });

  it("normaliza o email", async () => {
    mockQuery.mockResolvedValue({
      rows: [row]
    });

    await repository.createPendingUser({
      name: " Utilizador Teste ",
      email: " TESTE@EXEMPLO.INVALID ",
      passwordHash: "hash-ficticio"
    });

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO app_users"),
      [
        "Utilizador Teste",
        "teste@exemplo.invalid",
        "hash-ficticio"
      ]
    );
  });

  it("nao devolve o hash da palavra-passe", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        ...row,
        password_hash: "hash-ficticio"
      }]
    });

    const result = await repository.createPendingUser({
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      passwordHash: "hash-ficticio"
    });

    expect(result).not.toHaveProperty("passwordHash");
    expect(result).not.toHaveProperty("password_hash");
  });

  it("propaga erros do PostgreSQL", async () => {
    mockQuery.mockRejectedValue(
      new Error("duplicate key value")
    );

    await expect(
      repository.createPendingUser({
        name: "Utilizador Teste",
        email: "teste@exemplo.invalid",
        passwordHash: "hash-ficticio"
      })
    ).rejects.toThrow("duplicate key value");
  });
  describe("findUserByEmail", () => {
    const userRow = {
      id: 1,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      password_hash: "hash-ficticio",
      status: "pending",
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-01"),
      approved_at: null,
      approved_by: null
    };

    it("normaliza o email antes da consulta", async () => {
      mockQuery.mockResolvedValue({
        rows: [userRow]
      });

      await repository.findUserByEmail(
        " TESTE@EXEMPLO.INVALID "
      );

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining("FROM app_users"),
        ["teste@exemplo.invalid"]
      );
    });

    it("devolve o utilizador e o hash separadamente", async () => {
      mockQuery.mockResolvedValue({
        rows: [userRow]
      });

      const result = await repository.findUserByEmail(
        "teste@exemplo.invalid"
      );

      expect(result?.user.status).toBe("pending");
      expect(result?.passwordHash).toBe("hash-ficticio");

      expect(result?.user).not.toHaveProperty(
        "password_hash"
      );

      expect(result?.user).not.toHaveProperty(
        "passwordHash"
      );
    });

    it("devolve null quando o utilizador nao existe", async () => {
      mockQuery.mockResolvedValue({
        rows: []
      });

      const result = await repository.findUserByEmail(
        "inexistente@exemplo.invalid"
      );

      expect(result).toBeNull();
    });

    it("propaga erros do PostgreSQL", async () => {
      mockQuery.mockRejectedValue(
        new Error("database unavailable")
      );

      await expect(
        repository.findUserByEmail(
          "teste@exemplo.invalid"
        )
      ).rejects.toThrow("database unavailable");
    });
  });
});