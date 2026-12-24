import type {
  Request,
  Response
} from "express";

const mockFindPendingUsers = jest.fn();

jest.mock(
  "../../src/repositories/app-user.repository",
  () => ({
    findPendingUsers: mockFindPendingUsers
  })
);

import {
  getPendingUsers
} from "../../src/controllers/app-user-admin.controller";

describe("app-user-admin.controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
});