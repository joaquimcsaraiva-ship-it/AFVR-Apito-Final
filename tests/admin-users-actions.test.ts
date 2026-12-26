import { readFileSync } from "fs";
import { join } from "path";

describe("admin users actions", () => {
  const html = readFileSync(
    join(process.cwd(), "public/admin-users.html"),
    "utf8"
  );

  it("apresenta confirmação antes de aprovar", () => {
    expect(html).toContain(
      'approveButton.addEventListener("click"'
    );

    expect(html).toContain(
      "Tem a certeza de que pretende aprovar"
    );
  });

  it("apresenta confirmação antes de rejeitar", () => {
    expect(html).toContain(
      'rejectButton.addEventListener("click"'
    );

    expect(html).toContain(
      "Tem a certeza de que pretende REJEITAR"
    );
  });

  it("possui função de comunicação administrativa", () => {
    expect(html).toContain(
      "async function submitUserAction(userId, action)"
    );

    expect(html).toContain(
      'method: "POST"'
    );
  });

  it("limita as operações a aprovação e rejeição", () => {
    expect(html).toContain(
      '["approve", "reject"].includes(action)'
    );
  });

it("permite aprovação real mantendo a confirmação", () => {
  expect(html).toContain(
    "const ENABLE_LIVE_USER_ACTIONS = true;"
  );

    const approveStart = html.indexOf(
      'approveButton.addEventListener("click"'
    );

    const guardPosition = html.indexOf(
      "if (!ENABLE_LIVE_USER_ACTIONS)",
      approveStart
    );

    const apiCallPosition = html.indexOf(
      "await submitUserAction(",
      approveStart
    );

    expect(approveStart).toBeGreaterThanOrEqual(0);
    expect(guardPosition).toBeGreaterThan(approveStart);
    expect(apiCallPosition).toBeGreaterThan(guardPosition);
  });

  it("valida o identificador devolvido pela API", () => {
    expect(html).toContain(
      "data.user.id !== userId"
    );
  });

  it("valida o estado devolvido pela API", () => {
    expect(html).toContain(
      "data.user.status !== expectedStatus"
    );

    expect(html).toContain(
      'action === "approve" ? "approved" : "rejected"'
    );
  });

  it("trata respostas HTTP de acesso negado", () => {
    expect(html).toContain(
      "response.status === 401"
    );

    expect(html).toContain(
      "response.status === 403"
    );

    expect(html).toContain(
      "response.status === 409"
    );
  });
  function getSubmitUserAction() {
    const match = html.match(
      /async function submitUserAction\(userId, action\) \{[\s\S]*?\n  \}/
    );

    if (!match) {
      throw new Error(
        "Função submitUserAction não encontrada."
      );
    }

    return new Function(
      "fetch",
      `${match[0]}; return submitUserAction;`
    );
  }
  it("simula uma aprovação bem-sucedida", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({
        user: {
          id: 123,
          status: "approved"
        }
      })
    });

    const factory = getSubmitUserAction();
    const submitUserAction = factory(mockFetch);

    const result = await submitUserAction(123, "approve");

    expect(result.user.id).toBe(123);
    expect(result.user.status).toBe("approved");

    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/admin/users/123/approve",
      {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store"
      }
    );
  });
  it("simula uma rejeição bem-sucedida", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({
        user: {
          id: 456,
          status: "rejected"
        }
      })
    });

    const factory = getSubmitUserAction();
    const submitUserAction = factory(mockFetch);

    const result = await submitUserAction(456, "reject");

    expect(result.user.id).toBe(456);
    expect(result.user.status).toBe("rejected");

    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/admin/users/456/reject",
      {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store"
      }
    );
  });
  it.each([
    0,
    -1,
    1.5,
    Number.NaN,
    Number.MAX_SAFE_INTEGER + 1
  ])(
    "bloqueia identificador inválido %s",
    async (userId) => {
      const mockFetch = jest.fn();
      const factory = getSubmitUserAction();
      const submitUserAction = factory(mockFetch);

      await expect(
        submitUserAction(userId, "approve")
      ).rejects.toThrow(
        "Identificador de utilizador inválido."
      );

      expect(mockFetch).not.toHaveBeenCalled();
    }
  );
  it.each([
    [
      401,
      "Sessão expirada. Inicie sessão novamente."
    ],
    [
      403,
      "Não tem autorização para executar esta operação."
    ],
    [
      409,
      "Este pedido já foi decidido ou deixou de estar disponível."
    ]
  ])(
    "trata corretamente o erro HTTP %s",
    async (status, expectedMessage) => {
      const mockFetch = jest.fn().mockResolvedValue({
        status,
        ok: false
      });

      const factory = getSubmitUserAction();
      const submitUserAction = factory(mockFetch);

      await expect(
        submitUserAction(123, "approve")
      ).rejects.toThrow(expectedMessage);

      expect(mockFetch).toHaveBeenCalledTimes(1);
    }
  );
  it.each([
    [
      "identificador diferente",
      { user: { id: 999, status: "approved" } }
    ],
    [
      "estado incorreto",
      { user: { id: 123, status: "rejected" } }
    ],
    [
      "utilizador ausente",
      {}
    ]
  ])(
    "rejeita resposta com %s",
    async (_description, responseData) => {
      const mockFetch = jest.fn().mockResolvedValue({
        status: 200,
        ok: true,
        json: async () => responseData
      });

      const factory = getSubmitUserAction();
      const submitUserAction = factory(mockFetch);

      await expect(
        submitUserAction(123, "approve")
      ).rejects.toThrow();

      expect(mockFetch).toHaveBeenCalledTimes(1);
    }
  );

  it("rejeita respostas JSON inválidas", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => {
        throw new SyntaxError("JSON inválido");
      }
    });

    const factory = getSubmitUserAction();
    const submitUserAction = factory(mockFetch);

    await expect(
      submitUserAction(123, "approve")
    ).rejects.toThrow("JSON inválido");

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("trata falhas de comunicação com a API", async () => {
    const mockFetch = jest.fn().mockRejectedValue(
      new Error("Falha de rede simulada")
    );

    const factory = getSubmitUserAction();
    const submitUserAction = factory(mockFetch);

    await expect(
      submitUserAction(123, "approve")
    ).rejects.toThrow("Falha de rede simulada");

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
  it("apresenta mensagens de erro conhecidas", () => {
    const match = html.match(
      /function showUserActionError\(error\) \{[\s\S]*?\n  \}/
    );

    expect(match).not.toBeNull();

    const statusMessage = {
      textContent: ""
    };

    const mockAlert = jest.fn();

    const factory = new Function(
      "statusMessage",
      "window",
      `${match![0]}; return showUserActionError;`
    );

    const showUserActionError = factory(
      statusMessage,
      { alert: mockAlert }
    );

    const message =
      "Sessão expirada. Inicie sessão novamente.";

    showUserActionError(new Error(message));

    expect(statusMessage.textContent).toBe(message);
    expect(mockAlert).toHaveBeenCalledWith(message);
  });
  it("oculta mensagens técnicas inesperadas", () => {
    const match = html.match(
      /function showUserActionError\(error\) \{[\s\S]*?\n  \}/
    );

    expect(match).not.toBeNull();

    const statusMessage = {
      textContent: ""
    };

    const mockAlert = jest.fn();

    const factory = new Function(
      "statusMessage",
      "window",
      `${match![0]}; return showUserActionError;`
    );

    const showUserActionError = factory(
      statusMessage,
      { alert: mockAlert }
    );

    showUserActionError(
      new Error("Detalhes internos da base de dados")
    );

    const expectedMessage =
      "Ocorreu um erro de comunicação. Tente novamente.";

    expect(statusMessage.textContent).toBe(expectedMessage);
    expect(mockAlert).toHaveBeenCalledWith(expectedMessage);

    expect(statusMessage.textContent).not.toContain(
      "base de dados"
    );
  });
  it("atualiza a lista apenas após validar a resposta", () => {
    const functionStart = html.indexOf(
      "async function loadPendingUsers()"
    );

    const validationPosition = html.indexOf(
      "if (!Array.isArray(data.users))",
      functionStart
    );

    const clearPosition = html.indexOf(
      "pendingUsers.replaceChildren()",
      functionStart
    );

    const renderPosition = html.indexOf(
      "for (const user of data.users)",
      functionStart
    );

    expect(functionStart).toBeGreaterThanOrEqual(0);
    expect(validationPosition).toBeGreaterThan(functionStart);
    expect(clearPosition).toBeGreaterThan(validationPosition);
    expect(renderPosition).toBeGreaterThan(clearPosition);
  });
  it("impede aprovação real em modo de demonstração", async () => {
    const match = html.match(
      /approveButton\.addEventListener\("click",\s*(async\s*\(\)\s*=>\s*\{[\s\S]*?\n\s{8}\})\);/
    );

    expect(match).not.toBeNull();

    const mockConfirm = jest.fn().mockReturnValue(true);
    const mockAlert = jest.fn();
    const mockSubmit = jest.fn();
    const mockLoad = jest.fn();

    const approveButton = { disabled: false };
    const rejectButton = { disabled: false };

    const factory = new Function(
      "user",
      "approveButton",
      "rejectButton",
      "window",
      "submitUserAction",
      "loadPendingUsers",
      "showUserActionError",
      "ENABLE_LIVE_USER_ACTIONS",
      `let actionInProgress = false;
       const resetUserActions = () => {
         actionInProgress = false;
         approveButton.disabled = false;
         rejectButton.disabled = false;
       };
       return (${match![1]});`
    );

    const handler = factory(
      { id: 123, name: "Utilizador Teste", email: "teste@example.invalid" },
      approveButton,
      rejectButton,
      { confirm: mockConfirm, alert: mockAlert },
      mockSubmit,
      mockLoad,
      jest.fn(),
      false
    );

    await handler();

    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect(mockSubmit).not.toHaveBeenCalled();
    expect(mockLoad).not.toHaveBeenCalled();

    expect(mockAlert).toHaveBeenCalledWith(
      "Modo de demonstração ativo. Nenhuma aprovação foi executada."
    );

    expect(approveButton.disabled).toBe(false);
    expect(rejectButton.disabled).toBe(false);
  });
  it("impede rejeição real em modo de demonstração", async () => {
    const match = html.match(
      /rejectButton\.addEventListener\("click",\s*(async\s*\(\)\s*=>\s*\{[\s\S]*?\n\s{8}\})\);/
    );

    expect(match).not.toBeNull();

    const mockConfirm = jest.fn().mockReturnValue(true);
    const mockAlert = jest.fn();
    const mockSubmit = jest.fn();
    const mockLoad = jest.fn();

    const approveButton = { disabled: false };
    const rejectButton = { disabled: false };

    const factory = new Function(
      "user",
      "approveButton",
      "rejectButton",
      "window",
      "submitUserAction",
      "loadPendingUsers",
      "showUserActionError",
      "ENABLE_LIVE_USER_ACTIONS",
      `let actionInProgress = false;
       const resetUserActions = () => {
         actionInProgress = false;
         approveButton.disabled = false;
         rejectButton.disabled = false;
       };
       return (${match![1]});`
    );

    const handler = factory(
      { id: 456, name: "Utilizador Teste", email: "teste@example.invalid" },
      approveButton,
      rejectButton,
      { confirm: mockConfirm, alert: mockAlert },
      mockSubmit,
      mockLoad,
      jest.fn(),
      false
    );

    await handler();

    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect(mockSubmit).not.toHaveBeenCalled();
    expect(mockLoad).not.toHaveBeenCalled();

    expect(mockAlert).toHaveBeenCalledWith(
      "Modo de demonstração ativo. Nenhuma rejeição foi executada."
    );

    expect(approveButton.disabled).toBe(false);
    expect(rejectButton.disabled).toBe(false);
  });
});