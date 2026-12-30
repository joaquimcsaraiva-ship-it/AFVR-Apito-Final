import express from "express";
import request from "supertest";

import {
  createAdminToken
} from "../src/services/auth.service";

const mockCreateDraft = jest.fn();
const mockListArticles = jest.fn();
const mockUpdateDraft = jest.fn();
const mockDeleteDraft = jest.fn();

jest.mock("../src/services/editorial-news.service", () => ({
  createEditorialDraftService: (...args: unknown[]) =>
    mockCreateDraft(...args),

  listEditorialArticlesService: (...args: unknown[]) =>
    mockListArticles(...args),

  updateEditorialDraftService: (...args: unknown[]) =>
    mockUpdateDraft(...args),

  deleteEditorialDraftService: (...args: unknown[]) =>
    mockDeleteDraft(...args)
}));

import editorialNewsRoutes from "../src/routes/editorial-news.routes";

describe("editorial-news.routes", () => {
  const originalAdmin = process.env.ADMIN_USERNAME;
  const originalReview = process.env.PLAY_REVIEW_USERNAME;
  const originalSecret = process.env.AUTH_TOKEN_SECRET;

  const app = express();

  app.use(express.json());
  app.use("/api/admin/editorial-news", editorialNewsRoutes);

  beforeEach(() => {
    jest.clearAllMocks();

    process.env.ADMIN_USERNAME = "admin-test";
    process.env.PLAY_REVIEW_USERNAME = "googleplayreview";
    process.env.AUTH_TOKEN_SECRET =
      "test-only-signing-secret-with-sufficient-length";

    mockCreateDraft.mockResolvedValue(1);
    mockListArticles.mockResolvedValue([]);
    mockUpdateDraft.mockResolvedValue(true);
    mockDeleteDraft.mockResolvedValue(true);
  });

  afterAll(() => {
    if (originalAdmin === undefined) {
      delete process.env.ADMIN_USERNAME;
    } else {
      process.env.ADMIN_USERNAME = originalAdmin;
    }

    if (originalReview === undefined) {
      delete process.env.PLAY_REVIEW_USERNAME;
    } else {
      process.env.PLAY_REVIEW_USERNAME = originalReview;
    }

    if (originalSecret === undefined) {
      delete process.env.AUTH_TOKEN_SECRET;
    } else {
      process.env.AUTH_TOKEN_SECRET = originalSecret;
    }
  });

  const adminCookie = () => {
    const token = createAdminToken("admin-test");
    return `afvr_admin=${encodeURIComponent(token)}`;
  };

  it("bloqueia GET sem autenticação", async () => {
    const response = await request(app)
      .get("/api/admin/editorial-news");

    expect(response.status).toBe(401);
    expect(mockListArticles).not.toHaveBeenCalled();
  });

  it("bloqueia POST sem autenticação", async () => {
    const response = await request(app)
      .post("/api/admin/editorial-news")
      .send({
        title: "Teste",
        body: "Conteúdo de teste"
      });

    expect(response.status).toBe(401);
    expect(mockCreateDraft).not.toHaveBeenCalled();
  });

  it("bloqueia conta Google Play", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .get("/api/admin/editorial-news")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);
    expect(mockListArticles).not.toHaveBeenCalled();
  });

  it("permite listar artigos ao administrador principal", async () => {
    const response = await request(app)
      .get("/api/admin/editorial-news")
      .set("Cookie", adminCookie());

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      total: 0,
      articles: []
    });
  });

  it("permite criar rascunho ao administrador principal", async () => {
    const response = await request(app)
      .post("/api/admin/editorial-news")
      .set("Cookie", adminCookie())
      .send({
        title: "Notícia de teste",
        body: "Conteúdo de teste"
      });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe("draft");
    expect(mockCreateDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Notícia de teste",
        body: "Conteúdo de teste",
        author: "admin-test"
      })
    );
  });

it("rejeita pedido inválido", async () => {
  mockCreateDraft.mockRejectedValueOnce(
    new Error("Título é obrigatório.")
  );

  const response = await request(app)
    .post("/api/admin/editorial-news")
    .set("Cookie", adminCookie())
    .send({});

  expect(response.status).toBe(400);
  expect(mockCreateDraft).toHaveBeenCalledTimes(1);
});
it("bloqueia edição sem autenticação", async () => {
  const response = await request(app)
    .put("/api/admin/editorial-news/1")
    .send({
      title: "Teste",
      body: "Conteúdo"
    });

  expect(response.status).toBe(401);
  expect(mockUpdateDraft).not.toHaveBeenCalled();
});

it("permite editar rascunho ao administrador principal", async () => {
  const response = await request(app)
    .put("/api/admin/editorial-news/1")
    .set("Cookie", adminCookie())
    .send({
      title: "Notícia atualizada",
      body: "Novo conteúdo"
    });

  expect(response.status).toBe(200);
  expect(response.body.status).toBe("draft");

  expect(mockUpdateDraft).toHaveBeenCalledWith(
    1,
    expect.objectContaining({
      title: "Notícia atualizada",
      body: "Novo conteúdo"
    })
  );
});

it("devolve 404 para rascunho inexistente", async () => {
  mockUpdateDraft.mockResolvedValueOnce(false);

  const response = await request(app)
    .put("/api/admin/editorial-news/999")
    .set("Cookie", adminCookie())
    .send({
      title: "Teste",
      body: "Conteúdo"
    });

  expect(response.status).toBe(404);
});
it("bloqueia eliminação sem autenticação", async () => {
  const response = await request(app)
    .delete("/api/admin/editorial-news/1");

  expect(response.status).toBe(401);
  expect(mockDeleteDraft).not.toHaveBeenCalled();
});

it("rejeita identificador inválido na eliminação", async () => {
  const response = await request(app)
    .delete("/api/admin/editorial-news/abc")
    .set("Cookie", adminCookie());

  expect(response.status).toBe(400);
  expect(mockDeleteDraft).not.toHaveBeenCalled();
});

it("devolve 404 para rascunho não eliminável", async () => {
  mockDeleteDraft.mockResolvedValueOnce(false);

  const response = await request(app)
    .delete("/api/admin/editorial-news/999")
    .set("Cookie", adminCookie());

  expect(response.status).toBe(404);
});

it("permite eliminar rascunho ao administrador principal", async () => {
  const response = await request(app)
    .delete("/api/admin/editorial-news/1")
    .set("Cookie", adminCookie());

  expect(response.status).toBe(200);
  expect(response.body.message).toBe(
    "Rascunho eliminado com sucesso."
  );
  expect(mockDeleteDraft).toHaveBeenCalledWith(1);
});
});