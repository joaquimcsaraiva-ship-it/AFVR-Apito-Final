import express from "express";
import request from "supertest";

const mockRequireMainAdmin = jest.fn();
const mockSearchPlayerProfiles = jest.fn();
const mockCreatePlayerPhotoAuthorization = jest.fn();
const mockListPlayerPhotoAuthorizations = jest.fn();
const mockReviewPlayerPhotoAuthorization = jest.fn();

jest.mock("../src/middleware/require-main-admin", () => ({
  requireMainAdmin: (req: any, res: any, next: any) =>
    mockRequireMainAdmin(req, res, next)
}));

jest.mock("../src/repositories/player-profile.repository", () => ({
  searchPlayerProfiles: (term: string) =>
    mockSearchPlayerProfiles(term)
}));
jest.mock(
  "../src/repositories/player-photo-authorization.repository",
  () => ({
    createPlayerPhotoAuthorization: (...args: unknown[]) =>
      mockCreatePlayerPhotoAuthorization(...args),

    listPlayerPhotoAuthorizations: (...args: unknown[]) =>
  mockListPlayerPhotoAuthorizations(...args),

reviewPlayerPhotoAuthorization: (...args: unknown[]) =>
  mockReviewPlayerPhotoAuthorization(...args)
  })
);
import playerPhotoAdminRoutes from
  "../src/routes/player-photo-admin.routes";

describe("player-photo-admin.routes", () => {
  const app = express();

  app.use(express.json());
  app.use("/api/admin/player-photos", playerPhotoAdminRoutes);

  beforeEach(() => {
    jest.resetAllMocks();

    mockRequireMainAdmin.mockImplementation(
  (_req, res, next) => {
    res.locals.mainAdminUsername = "Test Admin";
    next();
  }
);

    mockSearchPlayerProfiles.mockResolvedValue([]);
mockCreatePlayerPhotoAuthorization.mockResolvedValue({
  id: 1,
  fpfPlayerId: 4534238,
  photoSource: "Clube",
  evidenceReference: "Documento de teste",
  authorizedBy: "Responsável autorizado",
  authorizationScope: "Perfil do jogador",
  authorizationExpiresAt: null,
  status: "pending",
  createdAt: new Date("2027-01-01T12:00:00Z")
});

mockListPlayerPhotoAuthorizations.mockResolvedValue([]);
  });

  it("bloqueia utilizadores nao autenticados", async () => {
    mockRequireMainAdmin.mockImplementation((_req, res) => {
      res.status(401).json({
        message: "Não autenticado."
      });
    });

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(401);
    expect(mockSearchPlayerProfiles).not.toHaveBeenCalled();
  });

  it("bloqueia utilizadores sem permissoes", async () => {
    mockRequireMainAdmin.mockImplementation((_req, res) => {
      res.status(403).json({
        message: "Acesso negado."
      });
    });

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(403);
    expect(mockSearchPlayerProfiles).not.toHaveBeenCalled();
  });

  it("permite pesquisa ao administrador principal", async () => {
    const players = [{
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira"
    }];

    mockSearchPlayerProfiles.mockResolvedValue(players);

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      players,
      total: 1
    });

    expect(mockSearchPlayerProfiles)
      .toHaveBeenCalledWith("Daniel");
  });

  it("rejeita pesquisas invalidas", async () => {
    const response = await request(app)
      .get("/api/admin/player-photos/search");

    expect(response.status).toBe(400);
    expect(mockSearchPlayerProfiles).not.toHaveBeenCalled();
  });

  it("nao devolve dados fotograficos", async () => {
    mockSearchPlayerProfiles.mockResolvedValue([{
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira"
    }]);

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(200);

    const player = response.body.players[0];

    expect(player).not.toHaveProperty("photoUrl");
    expect(player).not.toHaveProperty("photoAuthorized");
    expect(player).not.toHaveProperty("photoSource");
  });
const validAuthorization = {
  fpfPlayerId: 4534238,
  photoSource: "Clube",
  evidenceReference: "Documento de teste",
  authorizedBy: "Responsável autorizado",
  authorizationScope: "Perfil do jogador"
};

it("regista uma autorizacao pendente", async () => {
  const response = await request(app)
    .post("/api/admin/player-photos/authorizations")
    .send(validAuthorization);

  expect(response.status).toBe(201);
  expect(response.body.authorization.status).toBe("pending");

  expect(mockCreatePlayerPhotoAuthorization)
    .toHaveBeenCalledWith({
      ...validAuthorization,
      authorizationExpiresAt: null,
      photoSha256: null
    });
});

it("rejeita autorizacoes com dados invalidos", async () => {
  const response = await request(app)
    .post("/api/admin/player-photos/authorizations")
    .send({
      ...validAuthorization,
      fpfPlayerId: -1
    });

  expect(response.status).toBe(400);
  expect(mockCreatePlayerPhotoAuthorization)
    .not.toHaveBeenCalled();
});

it("bloqueia registo sem autenticacao", async () => {
  mockRequireMainAdmin.mockImplementation((_req, res) => {
    res.status(401).json({
      message: "Não autenticado."
    });
  });

  const response = await request(app)
    .post("/api/admin/player-photos/authorizations")
    .send(validAuthorization);

  expect(response.status).toBe(401);
  expect(mockCreatePlayerPhotoAuthorization)
    .not.toHaveBeenCalled();
});

it("bloqueia registo sem permissoes", async () => {
  mockRequireMainAdmin.mockImplementation((_req, res) => {
    res.status(403).json({
      message: "Acesso negado."
    });
  });

  const response = await request(app)
    .post("/api/admin/player-photos/authorizations")
    .send(validAuthorization);

  expect(response.status).toBe(403);
  expect(mockCreatePlayerPhotoAuthorization)
    .not.toHaveBeenCalled();
});

it("trata erros da base de dados", async () => {
  mockCreatePlayerPhotoAuthorization.mockRejectedValue(
    new Error("DATABASE_ERROR")
  );

  const response = await request(app)
    .post("/api/admin/player-photos/authorizations")
    .send(validAuthorization);

  expect(response.status).toBe(503);
});
it("consulta historico de autorizacoes", async () => {
  const authorizations = [{
    id: 1,
    fpfPlayerId: 4534238,
    photoSource: "Clube",
    evidenceReference: "Documento de teste",
    authorizedBy: "Responsável autorizado",
    authorizationScope: "Perfil do jogador",
    authorizationExpiresAt: null,
    status: "pending",
    reviewedBy: null,
    reviewedAt: null,
    revokedAt: null,
    createdAt: new Date("2027-01-01T12:00:00Z"),
    updatedAt: new Date("2027-01-01T12:00:00Z")
  }];

  mockListPlayerPhotoAuthorizations
    .mockResolvedValue(authorizations);

  const response = await request(app)
    .get("/api/admin/player-photos/authorizations/4534238");

  expect(response.status).toBe(200);
  expect(response.body.total).toBe(1);
  expect(response.body.authorizations[0].status)
    .toBe("pending");

  expect(mockListPlayerPhotoAuthorizations)
    .toHaveBeenCalledWith(4534238);
});

it("bloqueia historico sem autenticacao", async () => {
  mockRequireMainAdmin.mockImplementation((_req, res) => {
    res.status(401).json({
      message: "Não autenticado."
    });
  });

  const response = await request(app)
    .get("/api/admin/player-photos/authorizations/4534238");

  expect(response.status).toBe(401);
  expect(mockListPlayerPhotoAuthorizations)
    .not.toHaveBeenCalled();
});

it("bloqueia historico sem permissoes", async () => {
  mockRequireMainAdmin.mockImplementation((_req, res) => {
    res.status(403).json({
      message: "Acesso negado."
    });
  });

  const response = await request(app)
    .get("/api/admin/player-photos/authorizations/4534238");

  expect(response.status).toBe(403);
  expect(mockListPlayerPhotoAuthorizations)
    .not.toHaveBeenCalled();
});

it("rejeita identificador FPF invalido", async () => {
  const response = await request(app)
    .get("/api/admin/player-photos/authorizations/abc");

  expect(response.status).toBe(400);
  expect(mockListPlayerPhotoAuthorizations)
    .not.toHaveBeenCalled();
});

it("trata erros ao consultar historico", async () => {
  mockListPlayerPhotoAuthorizations.mockRejectedValue(
    new Error("DATABASE_ERROR")
  );

  const response = await request(app)
    .get("/api/admin/player-photos/authorizations/4534238");

  expect(response.status).toBe(503);
});
it("aprova autorizacao pela rota administrativa", async () => {
  mockReviewPlayerPhotoAuthorization.mockResolvedValueOnce(true);

  const response = await request(app)
    .patch("/api/admin/player-photos/authorizations/10/review")
    .send({
      decision: "approved",
      reviewedBy: "Administrador Falso"
    });

  expect(response.status).toBe(200);

  expect(mockReviewPlayerPhotoAuthorization).toHaveBeenCalledWith({
    authorizationId: 10,
    decision: "approved",
    reviewedBy: "Test Admin"
  });

  expect(response.body).toEqual({
    message: "Decisao registada com sucesso.",
    authorizationId: 10,
    decision: "approved"
  });
});
it("rejeita autorizacao pela rota administrativa", async () => {
  mockReviewPlayerPhotoAuthorization.mockResolvedValueOnce(true);

  const response = await request(app)
    .patch("/api/admin/player-photos/authorizations/10/review")
    .send({
      decision: "rejected"
    });

  expect(response.status).toBe(200);

  expect(mockReviewPlayerPhotoAuthorization).toHaveBeenCalledWith({
    authorizationId: 10,
    decision: "rejected",
    reviewedBy: "Test Admin"
  });

  expect(response.body.decision).toBe("rejected");
});
it("bloqueia aprovacao sem autenticacao", async () => {
  mockRequireMainAdmin.mockImplementation(
    (_req, res) => {
      res.status(401).json({
        message: "Nao autenticado."
      });
    }
  );

  const response = await request(app)
    .patch("/api/admin/player-photos/authorizations/10/review")
    .send({
      decision: "approved"
    });

  expect(response.status).toBe(401);

  expect(mockReviewPlayerPhotoAuthorization)
    .not.toHaveBeenCalled();
});
it("bloqueia aprovacao sem permissoes administrativas", async () => {
  mockRequireMainAdmin.mockImplementation(
    (_req, res) => {
      res.status(403).json({
        message: "Acesso negado."
      });
    }
  );

  const response = await request(app)
    .patch("/api/admin/player-photos/authorizations/10/review")
    .send({
      decision: "approved"
    });

  expect(response.status).toBe(403);

  expect(mockReviewPlayerPhotoAuthorization)
    .not.toHaveBeenCalled();
});
});