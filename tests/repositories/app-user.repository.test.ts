const mockQuery = jest.fn();
const mockClientQuery = jest.fn();
const mockClientRelease = jest.fn();
const mockConnect = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery,
    connect: mockConnect
  }
}));

import * as repository from "../../src/repositories/app-user.repository";

describe("app-user.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockConnect.mockResolvedValue({
      query: mockClientQuery,
      release: mockClientRelease
    });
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
  describe("findPendingUsers", () => {
    const pendingRow = {
      id: 10,
      name: "Utilizador Pendente",
      email: "pendente@exemplo.invalid",
      status: "pending",
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-01"),
      approved_at: null,
      approved_by: null
    };

    it("consulta apenas utilizadores pendentes", async () => {
      mockQuery.mockResolvedValue({
        rows: [pendingRow]
      });

      await repository.findPendingUsers();

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining("WHERE status = $1"),
        ["pending"]
      );
    });

    it("ordena os pedidos por data e identificador", async () => {
      mockQuery.mockResolvedValue({
        rows: []
      });

      await repository.findPendingUsers();

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining(
          "ORDER BY created_at ASC, id ASC"
        ),
        ["pending"]
      );
    });

    it("devolve os dados sem hashes de palavras-passe", async () => {
      mockQuery.mockResolvedValue({
        rows: [
          {
            ...pendingRow,
            password_hash: "hash-nao-devolver"
          }
        ]
      });

      const users = await repository.findPendingUsers();

      expect(users).toHaveLength(1);
      expect(users[0].status).toBe("pending");
      expect(users[0].email).toBe(
        "pendente@exemplo.invalid"
      );
      expect(users[0]).not.toHaveProperty(
        "password_hash"
      );
      expect(users[0]).not.toHaveProperty(
        "passwordHash"
      );
    });

    it("devolve lista vazia sem pedidos pendentes", async () => {
      mockQuery.mockResolvedValue({
        rows: []
      });

      await expect(
        repository.findPendingUsers()
      ).resolves.toEqual([]);
    });

    it("propaga erros do PostgreSQL", async () => {
      mockQuery.mockRejectedValue(
        new Error("database unavailable")
      );

      await expect(
        repository.findPendingUsers()
      ).rejects.toThrow("database unavailable");
    });
    it("converte identificadores recebidos como texto", async () => {
      mockQuery.mockResolvedValue({
        rows: [
          {
            ...pendingRow,
            id: "12"
          }
        ]
      });

      const users = await repository.findPendingUsers();

      expect(users).toHaveLength(1);
      expect(users[0].id).toBe(12);
      expect(Number.isSafeInteger(users[0].id)).toBe(true);
    });
  });
  describe("approvePendingUser", () => {
    const approvedRow = {
      id: 10,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "approved",
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-02"),
      approved_at: new Date("2026-01-02"),
      approved_by: "admin-principal"
    };

    it("aprova e regista auditoria na mesma transacao", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [approvedRow] })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.approvePendingUser(
        10,
        "admin-principal"
      );

      expect(result?.status).toBe("approved");

      expect(mockClientQuery.mock.calls[0][0]).toBe("BEGIN");
      expect(mockClientQuery.mock.calls[1][0]).toContain(
        "AND status = 'pending'"
      );
      expect(mockClientQuery.mock.calls[2][0]).toContain(
        "INSERT INTO app_user_audit"
      );
      expect(mockClientQuery.mock.calls[3][0]).toBe("COMMIT");

      expect(mockClientRelease).toHaveBeenCalledTimes(1);
    });

    it("regista o administrador responsavel", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [approvedRow] })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.approvePendingUser(
        10,
        " admin-principal "
      );

      expect(result?.approvedBy).toBe("admin-principal");

      expect(mockClientQuery.mock.calls[2][1]).toEqual([
        10,
        "approved",
        "pending",
        "approved",
        "admin-principal"
      ]);
    });

    it("rejeita identificadores invalidos", async () => {
      await expect(
        repository.approvePendingUser(
          0,
          "admin-principal"
        )
      ).rejects.toThrow(
        "APROVACAO_BLOQUEADA: identificador invalido."
      );

      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("rejeita administrador vazio", async () => {
      await expect(
        repository.approvePendingUser(
          10,
          "   "
        )
      ).rejects.toThrow(
        "APROVACAO_BLOQUEADA: administrador invalido."
      );

      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("faz ROLLBACK quando nao existe conta pendente", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({});

      const result = await repository.approvePendingUser(
        10,
        "admin-principal"
      );

      expect(result).toBeNull();

      expect(mockClientQuery.mock.calls[2][0]).toBe(
        "ROLLBACK"
      );

      expect(mockClientQuery).not.toHaveBeenCalledWith(
        "COMMIT"
      );

      expect(mockClientRelease).toHaveBeenCalledTimes(1);
    });

    it("faz ROLLBACK se a auditoria falhar", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [approvedRow] })
        .mockRejectedValueOnce(
          new Error("audit unavailable")
        )
        .mockResolvedValueOnce({});

      await expect(
        repository.approvePendingUser(
          10,
          "admin-principal"
        )
      ).rejects.toThrow("audit unavailable");

      expect(mockClientQuery.mock.calls[3][0]).toBe(
        "ROLLBACK"
      );

      expect(mockClientQuery).not.toHaveBeenCalledWith(
        "COMMIT"
      );

      expect(mockClientRelease).toHaveBeenCalledTimes(1);
    });

    it("nao devolve hashes de palavras-passe", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [
            {
              ...approvedRow,
              password_hash: "hash-confidencial"
            }
          ]
        })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.approvePendingUser(
        10,
        "admin-principal"
      );

      expect(result).not.toHaveProperty("password_hash");
      expect(result).not.toHaveProperty("passwordHash");
    });

    it("propaga erros PostgreSQL e liberta a ligacao", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(
          new Error("database unavailable")
        )
        .mockResolvedValueOnce({});

      await expect(
        repository.approvePendingUser(
          10,
          "admin-principal"
        )
      ).rejects.toThrow("database unavailable");

      expect(mockClientQuery.mock.calls[2][0]).toBe(
        "ROLLBACK"
      );

      expect(mockClientRelease).toHaveBeenCalledTimes(1);
    });
    it("descarta a ligacao quando COMMIT falha", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [approvedRow] })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockRejectedValueOnce(
          new Error("commit unavailable")
        );

      await expect(
        repository.approvePendingUser(
          10,
          "admin-principal"
        )
      ).rejects.toThrow("commit unavailable");

      expect(mockClientQuery).toHaveBeenCalledTimes(4);
      expect(mockClientQuery.mock.calls[3][0]).toBe("COMMIT");

      expect(mockClientQuery).not.toHaveBeenCalledWith(
        "ROLLBACK"
      );

      expect(mockClientRelease).toHaveBeenCalledTimes(1);
      expect(mockClientRelease).toHaveBeenCalledWith(true);
    });
    it("preserva o erro original quando ROLLBACK falha", async () => {
      const consoleError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      try {
        mockClientQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({ rows: [approvedRow] })
          .mockRejectedValueOnce(
            new Error("audit unavailable")
          )
          .mockRejectedValueOnce(
            new Error("rollback unavailable")
          );

        await expect(
          repository.approvePendingUser(
            10,
            "admin-principal"
          )
        ).rejects.toThrow("audit unavailable");

        expect(mockClientQuery).toHaveBeenCalledTimes(4);
        expect(mockClientQuery.mock.calls[3][0]).toBe(
          "ROLLBACK"
        );

        expect(mockClientQuery).not.toHaveBeenCalledWith(
          "COMMIT"
        );

        expect(mockClientRelease).toHaveBeenCalledTimes(1);
        expect(mockClientRelease).toHaveBeenCalledWith(true);
      } finally {
        consoleError.mockRestore();
      }
    });
  });

  describe("rejectPendingUser", () => {
    const rejectedRow = {
      id: 10,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "rejected",
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-02"),
      approved_at: null,
      approved_by: "admin-principal"
    };

    it("rejeita e regista auditoria na mesma transacao", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [rejectedRow] })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.rejectPendingUser(
        10,
        "admin-principal"
      );

      expect(result?.status).toBe("rejected");
      expect(mockClientQuery.mock.calls[0][0]).toBe("BEGIN");
      expect(mockClientQuery.mock.calls[1][0]).toContain(
        "AND status = 'pending'"
      );
      expect(mockClientQuery.mock.calls[2][0]).toContain(
        "INSERT INTO app_user_audit"
      );
      expect(mockClientQuery.mock.calls[2][1]).toEqual([
        10, "rejected", "pending", "rejected", "admin-principal"
      ]);
      expect(mockClientQuery.mock.calls[3][0]).toBe("COMMIT");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });

    it("normaliza o administrador responsavel", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [rejectedRow] })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      await repository.rejectPendingUser(
        10,
        " admin-principal "
      );

      expect(mockClientQuery.mock.calls[2][1][4]).toBe(
        "admin-principal"
      );
    });

    it("bloqueia identificadores invalidos", async () => {
      await expect(
        repository.rejectPendingUser(0, "admin-principal")
      ).rejects.toThrow(
        "REJEICAO_BLOQUEADA: identificador invalido."
      );

      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("bloqueia administrador vazio", async () => {
      await expect(
        repository.rejectPendingUser(10, "   ")
      ).rejects.toThrow(
        "REJEICAO_BLOQUEADA: administrador invalido."
      );

      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("reverte quando nao existe conta pendente", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({});

      await expect(
        repository.rejectPendingUser(10, "admin-principal")
      ).resolves.toBeNull();

      expect(mockClientQuery.mock.calls[2][0]).toBe("ROLLBACK");
      expect(mockClientQuery).not.toHaveBeenCalledWith("COMMIT");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });

    it("reverte quando a auditoria falha", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [rejectedRow] })
        .mockRejectedValueOnce(new Error("audit unavailable"))
        .mockResolvedValueOnce({});

      await expect(
        repository.rejectPendingUser(10, "admin-principal")
      ).rejects.toThrow("audit unavailable");

      expect(mockClientQuery.mock.calls[3][0]).toBe("ROLLBACK");
      expect(mockClientQuery).not.toHaveBeenCalledWith("COMMIT");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });

    it("descarta a ligacao quando COMMIT falha", async () => {
      const consoleError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      try {
        mockClientQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({ rows: [rejectedRow] })
          .mockResolvedValueOnce({ rowCount: 1 })
          .mockRejectedValueOnce(new Error("commit unavailable"));

        await expect(
          repository.rejectPendingUser(10, "admin-principal")
        ).rejects.toThrow("commit unavailable");

        expect(mockClientQuery).toHaveBeenCalledTimes(4);
        expect(mockClientQuery.mock.calls[3][0]).toBe("COMMIT");
        expect(mockClientQuery).not.toHaveBeenCalledWith("ROLLBACK");
        expect(mockClientRelease).toHaveBeenCalledWith(true);
      } finally {
        consoleError.mockRestore();
      }
    });

    it("preserva o erro original quando ROLLBACK falha", async () => {
      const consoleError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      try {
        mockClientQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({ rows: [rejectedRow] })
          .mockRejectedValueOnce(new Error("audit unavailable"))
          .mockRejectedValueOnce(new Error("rollback unavailable"));

        await expect(
          repository.rejectPendingUser(10, "admin-principal")
        ).rejects.toThrow("audit unavailable");

        expect(mockClientQuery).toHaveBeenCalledTimes(4);
        expect(mockClientQuery.mock.calls[3][0]).toBe("ROLLBACK");
        expect(mockClientRelease).toHaveBeenCalledWith(true);
      } finally {
        consoleError.mockRestore();
      }
    });

    it("nao devolve hashes de palavras-passe", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [{ ...rejectedRow, password_hash: "hash-confidencial" }]
        })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.rejectPendingUser(
        10,
        "admin-principal"
      );

      expect(result).not.toHaveProperty("password_hash");
      expect(result).not.toHaveProperty("passwordHash");
    });

    it("propaga erros PostgreSQL e liberta a ligacao", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error("database unavailable"))
        .mockResolvedValueOnce({});

      await expect(
        repository.rejectPendingUser(10, "admin-principal")
      ).rejects.toThrow("database unavailable");

      expect(mockClientQuery.mock.calls[2][0]).toBe("ROLLBACK");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });
  });
  describe("suspendApprovedUser", () => {
    const suspendedRow = {
      id: 10,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "suspended",
      created_at: new Date("2026-01-01"),
      updated_at: new Date("2026-01-03"),
      approved_at: new Date("2026-01-02"),
      approved_by: "admin-principal"
    };

    it("suspende e regista auditoria na mesma transacao", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [suspendedRow] })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.suspendApprovedUser(
        10, "admin-principal"
      );

      expect(result?.status).toBe("suspended");
      expect(mockClientQuery.mock.calls[0][0]).toBe("BEGIN");
      expect(mockClientQuery.mock.calls[1][0]).toContain(
        "AND status = 'approved'"
      );
      expect(mockClientQuery.mock.calls[2][0]).toContain(
        "INSERT INTO app_user_audit"
      );
      expect(mockClientQuery.mock.calls[2][1]).toEqual([
        10, "suspended", "approved", "suspended", "admin-principal"
      ]);
      expect(mockClientQuery.mock.calls[3][0]).toBe("COMMIT");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });

    it("preserva os dados da aprovacao original", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [suspendedRow] })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.suspendApprovedUser(
        10, "admin-principal"
      );

      expect(result?.approvedBy).toBe("admin-principal");
      expect(result?.approvedAt).toEqual(
        new Date("2026-01-02")
      );
    });

    it("bloqueia identificadores invalidos", async () => {
      await expect(
        repository.suspendApprovedUser(0, "admin-principal")
      ).rejects.toThrow(
        "SUSPENSAO_BLOQUEADA: identificador invalido."
      );

      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("bloqueia administrador vazio", async () => {
      await expect(
        repository.suspendApprovedUser(10, "   ")
      ).rejects.toThrow(
        "SUSPENSAO_BLOQUEADA: administrador invalido."
      );

      expect(mockConnect).not.toHaveBeenCalled();
    });

    it("reverte quando nao existe conta aprovada", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({});

      await expect(
        repository.suspendApprovedUser(10, "admin-principal")
      ).resolves.toBeNull();

      expect(mockClientQuery.mock.calls[2][0]).toBe("ROLLBACK");
      expect(mockClientQuery).not.toHaveBeenCalledWith("COMMIT");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });

    it("reverte quando a auditoria falha", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [suspendedRow] })
        .mockRejectedValueOnce(new Error("audit unavailable"))
        .mockResolvedValueOnce({});

      await expect(
        repository.suspendApprovedUser(10, "admin-principal")
      ).rejects.toThrow("audit unavailable");

      expect(mockClientQuery.mock.calls[3][0]).toBe("ROLLBACK");
      expect(mockClientQuery).not.toHaveBeenCalledWith("COMMIT");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });

    it("descarta a ligacao quando COMMIT falha", async () => {
      const consoleError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      try {
        mockClientQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({ rows: [suspendedRow] })
          .mockResolvedValueOnce({ rowCount: 1 })
          .mockRejectedValueOnce(new Error("commit unavailable"));

        await expect(
          repository.suspendApprovedUser(10, "admin-principal")
        ).rejects.toThrow("commit unavailable");

        expect(mockClientQuery).toHaveBeenCalledTimes(4);
        expect(mockClientQuery.mock.calls[3][0]).toBe("COMMIT");
        expect(mockClientQuery).not.toHaveBeenCalledWith("ROLLBACK");
        expect(mockClientRelease).toHaveBeenCalledWith(true);
      } finally {
        consoleError.mockRestore();
      }
    });

    it("preserva o erro original quando ROLLBACK falha", async () => {
      const consoleError = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      try {
        mockClientQuery
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({ rows: [suspendedRow] })
          .mockRejectedValueOnce(new Error("audit unavailable"))
          .mockRejectedValueOnce(new Error("rollback unavailable"));

        await expect(
          repository.suspendApprovedUser(10, "admin-principal")
        ).rejects.toThrow("audit unavailable");

        expect(mockClientQuery).toHaveBeenCalledTimes(4);
        expect(mockClientQuery.mock.calls[3][0]).toBe("ROLLBACK");
        expect(mockClientRelease).toHaveBeenCalledWith(true);
      } finally {
        consoleError.mockRestore();
      }
    });

    it("nao devolve hashes de palavras-passe", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [
            {
              ...suspendedRow,
              password_hash: "hash-confidencial"
            }
          ]
        })
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce({});

      const result = await repository.suspendApprovedUser(
        10, "admin-principal"
      );

      expect(result).not.toHaveProperty("password_hash");
      expect(result).not.toHaveProperty("passwordHash");
    });

    it("propaga erros PostgreSQL e liberta a ligacao", async () => {
      mockClientQuery
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error("database unavailable"))
        .mockResolvedValueOnce({});

      await expect(
        repository.suspendApprovedUser(10, "admin-principal")
      ).rejects.toThrow("database unavailable");

      expect(mockClientQuery.mock.calls[2][0]).toBe("ROLLBACK");
      expect(mockClientRelease).toHaveBeenCalledWith(false);
    });
  });
  it("consulta um utilizador pelo ID", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          ...row,
          status: "approved",
          password_hash: "hash-confidencial"
        }
      ]
    });

    const result = await repository.findUserById(1);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("FROM app_users"),
      [1]
    );

    expect(result).toEqual(
      expect.objectContaining({
        id: 1,
        name: "Utilizador Teste",
        email: "teste@exemplo.invalid",
        status: "approved"
      })
    );

    expect(result).not.toHaveProperty("passwordHash");
    expect(result).not.toHaveProperty("password_hash");
  });
  it("rejeita identificadores invalidos sem consultar a base de dados", async () => {
    const invalidIds = [
      0,
      -1,
      1.5,
      NaN,
      Infinity,
      Number.MAX_SAFE_INTEGER + 1
    ];

    for (const userId of invalidIds) {
      const result = await repository.findUserById(userId);

      expect(result).toBeNull();
    }

    expect(mockQuery).not.toHaveBeenCalled();
  });
  it("devolve null quando o utilizador nao existe", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    const result = await repository.findUserById(999);

    expect(result).toBeNull();

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("WHERE id = $1"),
      [999]
    );
  });
  });