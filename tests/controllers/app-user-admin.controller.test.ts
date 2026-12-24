import type {
  Request,
  Response
} from "express";

const mockFindPendingUsers = jest.fn();
const mockApprovePendingUser = jest.fn();
const mockRejectPendingUser = jest.fn();
const mockSuspendApprovedUser = jest.fn();

jest.mock(
  "../../src/repositories/app-user.repository",
  () => ({
    findPendingUsers: mockFindPendingUsers,
    approvePendingUser: mockApprovePendingUser,
    rejectPendingUser: mockRejectPendingUser,
    suspendApprovedUser: mockSuspendApprovedUser
  })
);

import {
  getPendingUsers,
  approveUser,
  rejectUser,
  suspendUser
} from "../../src/controllers/app-user-admin.controller";

describe("app-user-admin.controller", () => {
  const originalAdminUsername =
    process.env.ADMIN_USERNAME;

  const originalReviewUsername =
    process.env.PLAY_REVIEW_USERNAME;
  beforeEach(() => {
    jest.clearAllMocks();

    process.env.ADMIN_USERNAME = "admin-test";

    process.env.PLAY_REVIEW_USERNAME =
      "googleplayreview";
  });
  afterAll(() => {
    if (originalAdminUsername === undefined) {
      delete process.env.ADMIN_USERNAME;
    } else {
      process.env.ADMIN_USERNAME = originalAdminUsername;
    }

    if (originalReviewUsername === undefined) {
      delete process.env.PLAY_REVIEW_USERNAME;
    } else {
      process.env.PLAY_REVIEW_USERNAME =
        originalReviewUsername;
    }
  });
  it("devolve a lista de utilizadores pendentes", async () => {
    const pendingUsers = [
      {
        id: 1,
        name: "Utilizador Teste",
        email: "teste@exemplo.invalid",
        status: "pending"
      }
    ];

    mockFindPendingUsers.mockResolvedValue(pendingUsers);

    const req = {} as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await getPendingUsers(req, res);

    expect(mockFindPendingUsers).toHaveBeenCalledTimes(1);

    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      users: pendingUsers
    });

    expect(res.json).not.toHaveBeenCalledWith(
      expect.objectContaining({
        passwordHash: expect.anything()
      })
    );
  });
  it("devolve 503 quando a consulta falha", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockFindPendingUsers.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {} as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await getPendingUsers(req, res);

      expect(res.status).toHaveBeenCalledWith(503);

      expect(res.json).toHaveBeenCalledWith({
        message: "Nao foi possivel consultar os pedidos pendentes."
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
  it.each([
    "0",
    "-1",
    "abc",
    "1.5",
    "999999999999999999999"
  ])("rejeita aprovacao com ID invalido: %s", async (id) => {
    const req = {
      params: { id }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await approveUser(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: "Identificador de utilizador invalido."
    });

    expect(mockApprovePendingUser).not.toHaveBeenCalled();
  });
  it("bloqueia aprovacao sem administrador configurado", async () => {
    const originalAdmin = process.env.ADMIN_USERNAME;

    try {
      delete process.env.ADMIN_USERNAME;

      const req = {
        params: { id: "123" }
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await approveUser(req, res);

      expect(res.status).toHaveBeenCalledWith(403);

      expect(res.json).toHaveBeenCalledWith({
        message: "Administrador principal nao configurado."
      });

      expect(mockApprovePendingUser).not.toHaveBeenCalled();
    } finally {
      if (originalAdmin === undefined) {
        delete process.env.ADMIN_USERNAME;
      } else {
        process.env.ADMIN_USERNAME = originalAdmin;
      }
    }
  });
  it("aprova um utilizador pendente", async () => {
    const approvedUser = {
      id: 123,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "approved"
    };

    mockApprovePendingUser.mockResolvedValue(approvedUser);

    const req = {
      params: { id: "123" }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await approveUser(req, res);

    expect(mockApprovePendingUser).toHaveBeenCalledWith(
      123,
      "admin-test"
    );

    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      message: "Utilizador aprovado com sucesso.",
      user: approvedUser
    });
  });
  it("devolve 409 quando o pedido nao esta pendente", async () => {
    mockApprovePendingUser.mockResolvedValue(null);

    const req = {
      params: { id: "123" }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await approveUser(req, res);

    expect(mockApprovePendingUser).toHaveBeenCalledWith(
      123,
      "admin-test"
    );

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: "Pedido inexistente ou ja decidido."
    });
  });
  it("devolve 503 quando a aprovacao falha", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockApprovePendingUser.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {
        params: { id: "123" }
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await approveUser(req, res);

      expect(mockApprovePendingUser).toHaveBeenCalledWith(
        123,
        "admin-test"
      );

      expect(res.status).toHaveBeenCalledWith(503);

      expect(res.json).toHaveBeenCalledWith({
        message: "Nao foi possivel aprovar o utilizador."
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
  it.each([
    "0",
    "-1",
    "abc",
    "1.5",
    "999999999999999999999"
  ])("rejeita pedido de rejeicao com ID invalido: %s", async (id) => {
    const req = {
      params: { id }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await rejectUser(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: "Identificador de utilizador invalido."
    });

    expect(mockRejectPendingUser).not.toHaveBeenCalled();
  });
  it("bloqueia rejeicao sem administrador configurado", async () => {
    const originalAdmin = process.env.ADMIN_USERNAME;

    try {
      delete process.env.ADMIN_USERNAME;

      const req = {
        params: { id: "123" }
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await rejectUser(req, res);

      expect(res.status).toHaveBeenCalledWith(403);

      expect(res.json).toHaveBeenCalledWith({
        message: "Administrador principal nao configurado."
      });

      expect(mockRejectPendingUser).not.toHaveBeenCalled();
    } finally {
      if (originalAdmin === undefined) {
        delete process.env.ADMIN_USERNAME;
      } else {
        process.env.ADMIN_USERNAME = originalAdmin;
      }
    }
  });
  it("rejeita um utilizador pendente", async () => {
    const rejectedUser = {
      id: 123,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "rejected"
    };

    mockRejectPendingUser.mockResolvedValue(rejectedUser);

    const req = {
      params: { id: "123" }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await rejectUser(req, res);

    expect(mockRejectPendingUser).toHaveBeenCalledWith(
      123,
      "admin-test"
    );

    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      message: "Pedido de registo rejeitado com sucesso.",
      user: rejectedUser
    });
  });
  it("devolve 409 quando o pedido de rejeicao nao esta pendente", async () => {
    mockRejectPendingUser.mockResolvedValue(null);

    const req = {
      params: { id: "123" }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await rejectUser(req, res);

    expect(mockRejectPendingUser).toHaveBeenCalledWith(
      123,
      "admin-test"
    );

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: "Pedido inexistente ou ja decidido."
    });
  });
  it("devolve 503 quando a rejeicao falha", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockRejectPendingUser.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {
        params: { id: "123" }
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await rejectUser(req, res);

      expect(mockRejectPendingUser).toHaveBeenCalledWith(
        123,
        "admin-test"
      );

      expect(res.status).toHaveBeenCalledWith(503);

      expect(res.json).toHaveBeenCalledWith({
        message: "Nao foi possivel rejeitar o pedido."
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
  it.each([
    "0",
    "-1",
    "abc",
    "1.5",
    "999999999999999999999"
  ])("bloqueia suspensao com ID invalido: %s", async (id) => {
    const req = {
      params: { id }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await suspendUser(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: "Identificador de utilizador invalido."
    });

    expect(mockSuspendApprovedUser).not.toHaveBeenCalled();
  });
  it("bloqueia suspensao sem administrador configurado", async () => {
    const originalAdmin = process.env.ADMIN_USERNAME;

    try {
      delete process.env.ADMIN_USERNAME;

      const req = {
        params: { id: "123" }
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await suspendUser(req, res);

      expect(res.status).toHaveBeenCalledWith(403);

      expect(res.json).toHaveBeenCalledWith({
        message: "Administrador principal nao configurado."
      });

      expect(mockSuspendApprovedUser).not.toHaveBeenCalled();
    } finally {
      if (originalAdmin === undefined) {
        delete process.env.ADMIN_USERNAME;
      } else {
        process.env.ADMIN_USERNAME = originalAdmin;
      }
    }
  });
  it("suspende um utilizador aprovado", async () => {
    const suspendedUser = {
      id: 123,
      name: "Utilizador Teste",
      email: "teste@exemplo.invalid",
      status: "suspended"
    };

    mockSuspendApprovedUser.mockResolvedValue(suspendedUser);

    const req = {
      params: { id: "123" }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await suspendUser(req, res);

    expect(mockSuspendApprovedUser).toHaveBeenCalledWith(
      123,
      "admin-test"
    );

    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      message: "Utilizador suspenso com sucesso.",
      user: suspendedUser
    });
  });
  it("devolve 409 quando o utilizador nao esta aprovado", async () => {
    mockSuspendApprovedUser.mockResolvedValue(null);

    const req = {
      params: { id: "123" }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    await suspendUser(req, res);

    expect(mockSuspendApprovedUser).toHaveBeenCalledWith(
      123,
      "admin-test"
    );

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: "Utilizador inexistente ou nao aprovado."
    });
  });
  it("devolve 503 quando a suspensao falha", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockSuspendApprovedUser.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {
        params: { id: "123" }
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      await suspendUser(req, res);

      expect(mockSuspendApprovedUser).toHaveBeenCalledWith(
        123,
        "admin-test"
      );

      expect(res.status).toHaveBeenCalledWith(503);

      expect(res.json).toHaveBeenCalledWith({
        message: "Nao foi possivel suspender o utilizador."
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