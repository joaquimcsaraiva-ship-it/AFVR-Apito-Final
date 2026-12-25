import type { Request, Response } from "express";

const mockListClubNews = jest.fn();

jest.mock(
  "../../src/repositories/club-news.repository",
  () => ({
    listClubNews: (...args: unknown[]) =>
      mockListClubNews(...args)
  })
);

import {
  getClubNews
} from "../../src/controllers/club-news.controller";

describe("club-news.controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function createResponse() {
    return {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;
  }

  it("rejeita nome de clube vazio", async () => {
    const req = {
      query: { clubName: "" }
    } as unknown as Request;

    const res = createResponse();

    await getClubNews(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockListClubNews).not.toHaveBeenCalled();
  });

  it("rejeita nome de clube demasiado longo", async () => {
    const req = {
      query: { clubName: "A".repeat(181) }
    } as unknown as Request;

    const res = createResponse();

    await getClubNews(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockListClubNews).not.toHaveBeenCalled();
  });

  it("devolve noticias do clube", async () => {
    const articles = [
      {
        id: 1,
        clubName: "Clube Teste",
        title: "Notícia de teste",
        summary: "Resumo da notícia.",
        category: "news",
        articleUrl: null,
        publishedAt: null,
        scrapedAt: new Date("2026-01-01")
      }
    ];

    mockListClubNews.mockResolvedValue(articles);

    const req = {
      query: { clubName: " Clube Teste " }
    } as unknown as Request;

    const res = createResponse();

    await getClubNews(req, res);

    expect(mockListClubNews).toHaveBeenCalledWith(
      "Clube Teste",
      10
    );

    expect(res.json).toHaveBeenCalledWith({
      clubName: "Clube Teste",
      total: 1,
      articles
    });
  });

  it("devolve lista vazia quando nao existem noticias", async () => {
    mockListClubNews.mockResolvedValue([]);

    const req = {
      query: { clubName: "Clube Sem Noticias" }
    } as unknown as Request;

    const res = createResponse();

    await getClubNews(req, res);

    expect(res.json).toHaveBeenCalledWith({
      clubName: "Clube Sem Noticias",
      total: 0,
      articles: []
    });
  });

  it("trata erros sem expor detalhes internos", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockListClubNews.mockRejectedValue(
        new Error("database unavailable")
      );

      const req = {
        query: { clubName: "Clube Teste" }
      } as unknown as Request;

      const res = createResponse();

      await getClubNews(req, res);

      expect(res.status).toHaveBeenCalledWith(500);

      expect(res.json).toHaveBeenCalledWith({
        message:
          "Não foi possível consultar as notícias do clube."
      });
    } finally {
      consoleError.mockRestore();
    }
  });
});