import request from "supertest";

const mockRequireStatisticsAccess = jest.fn();
const mockGetClubNews = jest.fn();

jest.mock("../src/controllers/club-news.controller", () => ({
  getClubNews: (...args: unknown[]) =>
    mockGetClubNews(...args)
}));

jest.mock(
  "../src/middleware/require-statistics-access",
  () => ({
    requireStatisticsAccess: (
      req: unknown,
      res: unknown,
      next: unknown
    ) => mockRequireStatisticsAccess(req, res, next)
  })
);

import app from "../src/app";

describe("statistics page access", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("bloqueia visitantes na pagina de estatisticas", async () => {
    mockRequireStatisticsAccess.mockImplementation(
      (_req, res) => {
        res.status(401).json({
          message: "Autenticacao necessaria."
        });
      }
    );

    const response = await request(app)
      .get("/statistics.html");

    expect(response.status).toBe(401);

    expect(mockRequireStatisticsAccess).toHaveBeenCalledTimes(1);

    expect(response.text).not.toContain(
      "<title>Estatísticas"
    );
  });
  it("permite abrir a pagina quando autorizado", async () => {
    mockRequireStatisticsAccess.mockImplementation(
      (_req, _res, next) => {
        next();
      }
    );

    const response = await request(app)
      .get("/statistics.html");

    expect(response.status).toBe(200);

    expect(mockRequireStatisticsAccess).toHaveBeenCalledTimes(1);

    expect(response.headers["content-type"]).toContain(
      "text/html"
    );
  });
  it("mantem a pagina inicial publica", async () => {
    const response = await request(app)
      .get("/");

    expect(response.status).toBe(200);

    expect(response.headers["content-type"]).toContain(
      "text/html"
    );

    expect(mockRequireStatisticsAccess).not.toHaveBeenCalled();
  });
  it.each([
    "/statistics",
    "//statistics.html",
    "/./statistics.html"
  ])("nao permite acesso publico alternativo por %s", async (url) => {
    mockRequireStatisticsAccess.mockImplementation(
      (_req, res) => {
        res.status(401).json({
          message: "Autenticacao necessaria."
        });
      }
    );

    const response = await request(app).get(url);

    expect(response.status).not.toBe(200);

    expect(response.text).not.toContain(
      "<title>Estatísticas"
    );
  });
it("permite consultar noticias publicas sem autenticacao", async () => {
  mockGetClubNews.mockImplementation((_req, res) => {
    res.json({
      clubName: "Clube Teste",
      total: 0,
      articles: []
    });
  });

  const response = await request(app)
    .get("/api/club-news")
    .query({ clubName: "Clube Teste" });

  expect(response.status).toBe(200);
  expect(response.body).toEqual({
    clubName: "Clube Teste",
    total: 0,
    articles: []
  });

  expect(mockGetClubNews).toHaveBeenCalledTimes(1);
  expect(mockRequireStatisticsAccess).not.toHaveBeenCalled();
});
it("mantem a rota de noticias das estatisticas protegida", async () => {
  mockRequireStatisticsAccess.mockImplementation(
    (_req, res) => {
      res.status(401).json({
        message: "Autenticacao necessaria."
      });
    }
  );

  const response = await request(app)
    .get("/api/statistics/club-news")
    .query({ clubName: "Clube Teste" });

  expect(response.status).toBe(401);
  expect(mockRequireStatisticsAccess).toHaveBeenCalledTimes(1);
  expect(mockGetClubNews).not.toHaveBeenCalled();
});
});