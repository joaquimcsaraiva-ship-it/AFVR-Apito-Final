import express from "express";
import request from "supertest";
import {
  createAdminToken
} from "../src/services/auth.service";

const mockGetPendingUsers = jest.fn();
const mockApproveUser = jest.fn();
const mockRejectUser = jest.fn();
const mockSuspendUser = jest.fn();
const mockGetUserStats = jest.fn();
const mockGetRegisteredUsers = jest.fn();
const mockGetUserAuditHistory = jest.fn();
jest.mock("../src/controllers/app-user-admin.controller", () => ({
  getPendingUsers: (
    req: unknown,
    res: unknown
  ) => mockGetPendingUsers(req, res),

  approveUser: (
    req: unknown,
    res: unknown
  ) => mockApproveUser(req, res),

  rejectUser: (
    req: unknown,
    res: unknown
  ) => mockRejectUser(req, res),

suspendUser: (
  req: unknown,
  res: unknown
) => mockSuspendUser(req, res),

getUserStats: (
  req: unknown,
  res: unknown
) => mockGetUserStats(req, res),

getRegisteredUsers: (
  req: unknown,
  res: unknown
) => mockGetRegisteredUsers(req, res),

getUserAuditHistory: (
  req: unknown,
  res: unknown
) => mockGetUserAuditHistory(req, res)
}));


import appUserAdminRoutes from "../src/routes/app-user-admin.routes";

describe("app-user-admin.routes", () => {
  const originalAdminUsername =
    process.env.ADMIN_USERNAME;

  const originalReviewUsername =
    process.env.PLAY_REVIEW_USERNAME;

  const originalSecret =
    process.env.AUTH_TOKEN_SECRET;
  const app = express();

  app.use(express.json());
  app.use("/api/admin/users", appUserAdminRoutes);

  beforeEach(() => {
    jest.clearAllMocks();

    process.env.ADMIN_USERNAME = "admin-test";

    process.env.PLAY_REVIEW_USERNAME =
      "googleplayreview";

    process.env.AUTH_TOKEN_SECRET =
      "test-only-signing-secret-with-sufficient-length";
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

    if (originalSecret === undefined) {
      delete process.env.AUTH_TOKEN_SECRET;
    } else {
      process.env.AUTH_TOKEN_SECRET = originalSecret;
    }
  });
  it("bloqueia acesso a sessao administrativa sem autenticacao", async () => {
    const response = await request(app)
      .get("/api/admin/users/session");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      message: "Autenticacao administrativa necessaria."
    });
  });
  it("bloqueia sessao administrativa da conta Google Play", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .get("/api/admin/users/session")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      message: "Acesso exclusivo ao administrador principal."
    });
  });
  it("permite sessao ao administrador principal", async () => {
    const token = createAdminToken("admin-test");

    const response = await request(app)
      .get("/api/admin/users/session")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      isMainAdmin: true
    });
  });
  it("bloqueia visitantes nao autenticados", async () => {
    const response = await request(app)
      .get("/api/admin/users/pending");

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      message: "Autenticacao administrativa necessaria."
    });

    expect(mockGetPendingUsers).not.toHaveBeenCalled();
  });
  it("bloqueia a conta de revisao da Google Play", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .get("/api/admin/users/pending")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);

    expect(response.body).toEqual({
      message: "Acesso exclusivo ao administrador principal."
    });

    expect(mockGetPendingUsers).not.toHaveBeenCalled();
  });
  it("permite ao administrador principal consultar pedidos pendentes", async () => {
    const token = createAdminToken("admin-test");

    mockGetPendingUsers.mockImplementation((_req, res) => {
      res.status(200).json({
        users: [
          {
            id: 1,
            name: "Utilizador Teste",
            email: "teste@exemplo.invalid",
            status: "pending"
          }
        ]
      });
    });

    const response = await request(app)
      .get("/api/admin/users/pending")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(200);

    expect(response.body.users).toHaveLength(1);

    expect(response.body.users[0].status).toBe("pending");

    expect(mockGetPendingUsers).toHaveBeenCalledTimes(1);
  });
  it("bloqueia historico sem autenticacao", async () => {
    const response = await request(app)
      .get("/api/admin/users/audit-history");

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      message: "Autenticacao administrativa necessaria."
    });

    expect(mockGetUserAuditHistory).not.toHaveBeenCalled();
  });

  it("bloqueia historico para conta Google Play", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .get("/api/admin/users/audit-history")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);

    expect(response.body).toEqual({
      message: "Acesso exclusivo ao administrador principal."
    });

    expect(mockGetUserAuditHistory).not.toHaveBeenCalled();
  });

  it("permite historico ao administrador principal", async () => {
    const token = createAdminToken("admin-test");

    mockGetUserAuditHistory.mockImplementation((_req, res) => {
      res.status(200).json({
        total: 0,
        history: []
      });
    });

    const response = await request(app)
      .get("/api/admin/users/audit-history")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      total: 0,
      history: []
    });

    expect(mockGetUserAuditHistory).toHaveBeenCalledTimes(1);
  });
  it("bloqueia aprovacao sem autenticacao", async () => {
    const response = await request(app)
      .post("/api/admin/users/123/approve");

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      message: "Autenticacao administrativa necessaria."
    });

    expect(mockApproveUser).not.toHaveBeenCalled();
  });
  it("bloqueia aprovacao pela conta de revisao", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .post("/api/admin/users/123/approve")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);

    expect(response.body).toEqual({
      message: "Acesso exclusivo ao administrador principal."
    });

    expect(mockApproveUser).not.toHaveBeenCalled();
  });
  it("permite aprovacao pelo administrador principal", async () => {
    const token = createAdminToken("admin-test");

    mockApproveUser.mockImplementation((_req, res) => {
      res.status(200).json({
        message: "Utilizador aprovado com sucesso.",
        user: {
          id: 123,
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          status: "approved"
        }
      });
    });

    const response = await request(app)
      .post("/api/admin/users/123/approve")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(200);

    expect(response.body.user.status).toBe("approved");

    expect(mockApproveUser).toHaveBeenCalledTimes(1);
  });
  it("bloqueia rejeicao sem autenticacao", async () => {
    const response = await request(app)
      .post("/api/admin/users/123/reject");

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      message: "Autenticacao administrativa necessaria."
    });

    expect(mockRejectUser).not.toHaveBeenCalled();
  });
  it("bloqueia rejeicao pela conta de revisao", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .post("/api/admin/users/123/reject")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);

    expect(response.body).toEqual({
      message: "Acesso exclusivo ao administrador principal."
    });

    expect(mockRejectUser).not.toHaveBeenCalled();
  });
  it("permite rejeicao pelo administrador principal", async () => {
    const token = createAdminToken("admin-test");

    mockRejectUser.mockImplementation((_req, res) => {
      res.status(200).json({
        message: "Pedido de registo rejeitado com sucesso.",
        user: {
          id: 123,
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          status: "rejected"
        }
      });
    });

    const response = await request(app)
      .post("/api/admin/users/123/reject")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(200);

    expect(response.body.user.status).toBe("rejected");

    expect(mockRejectUser).toHaveBeenCalledTimes(1);
  });
  it("bloqueia suspensao sem autenticacao", async () => {
    const response = await request(app)
      .post("/api/admin/users/123/suspend");

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      message: "Autenticacao administrativa necessaria."
    });

    expect(mockSuspendUser).not.toHaveBeenCalled();
  });
  it("bloqueia suspensao pela conta de revisao", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .post("/api/admin/users/123/suspend")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);

    expect(response.body).toEqual({
      message: "Acesso exclusivo ao administrador principal."
    });

    expect(mockSuspendUser).not.toHaveBeenCalled();
  });
  it("permite suspensao pelo administrador principal", async () => {
    const token = createAdminToken("admin-test");

    mockSuspendUser.mockImplementation((_req, res) => {
      res.status(200).json({
        message: "Utilizador suspenso com sucesso.",
        user: {
          id: 123,
          name: "Utilizador Teste",
          email: "teste@exemplo.invalid",
          status: "suspended"
        }
      });
    });

    const response = await request(app)
      .post("/api/admin/users/123/suspend")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(200);

    expect(response.body.user.status).toBe("suspended");

    expect(mockSuspendUser).toHaveBeenCalledTimes(1);
  });
});