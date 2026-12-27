import type { Request, Response } from "express";

const mockListClubNews = jest.fn();
const mockListRegionalNewsByClub = jest.fn();

jest.mock(
  "../../src/repositories/regional-news.repository",
  () => ({
    listRegionalNewsByClub: (...args: unknown[]) =>
      mockListRegionalNewsByClub(...args)
  })
);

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
  mockListRegionalNewsByClub.mockResolvedValue([]);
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
  articles: [
    {
      ...articles[0],
      sourceName: "Clube Teste",
      sourceType: "club"
    }
  ]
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
it("combina noticias dos clubes e regionais por data", async () => {
  const clubArticle = {
    id: 1,
    clubName: "Clube Teste",
    title: "Noticia do clube",
    summary: "Resumo do clube",
    category: "news",
    articleUrl: "https://clube.pt/noticia",
    publishedAt: new Date("2026-01-01"),
    scrapedAt: new Date("2026-01-02")
  };

  const regionalArticle = {
    id: 2,
    sourceName: "Jornal Regional",
    title: "Noticia regional",
    summary: "Resumo regional",
    category: "desporto",
    articleUrl: "https://jornal.pt/noticia",
    publishedAt: new Date("2026-01-03")
  };

  mockListClubNews.mockResolvedValue([clubArticle]);
  mockListRegionalNewsByClub.mockResolvedValue([regionalArticle]);

  const req = {
    query: { clubName: "Clube Teste" }
  } as unknown as Request;

  const res = createResponse();

  await getClubNews(req, res);

  expect(mockListRegionalNewsByClub).toHaveBeenCalledWith(
    "Clube Teste",
    10
  );

  expect(res.json).toHaveBeenCalledWith({
    clubName: "Clube Teste",
    total: 2,
    articles: [
      {
        ...regionalArticle,
        clubName: "Clube Teste",
        sourceType: "regional"
      },
      {
        ...clubArticle,
        sourceName: "Clube Teste",
        sourceType: "club"
      }
    ]
  });
});
it("elimina noticias duplicadas pelo URL", async () => {
  const clubArticle = {
    id: 1,
    clubName: "Clube Teste",
    title: "Noticia do clube",
    summary: "Resumo",
    category: "news",
    articleUrl: "https://exemplo.pt/noticia",
    publishedAt: new Date("2026-01-01"),
    scrapedAt: new Date("2026-01-02")
  };

  const regionalArticle = {
    id: 2,
    sourceName: "Jornal Regional",
    title: "Noticia regional",
    summary: "Resumo regional",
    category: "desporto",
    articleUrl: "https://exemplo.pt/noticia",
    publishedAt: new Date("2026-01-03")
  };

  mockListClubNews.mockResolvedValue([clubArticle]);
  mockListRegionalNewsByClub.mockResolvedValue([regionalArticle]);

  const req = {
    query: { clubName: "Clube Teste" }
  } as unknown as Request;

  const res = createResponse();

  await getClubNews(req, res);

  expect(res.json).toHaveBeenCalledWith({
    clubName: "Clube Teste",
    total: 1,
    articles: [
      {
        ...regionalArticle,
        clubName: "Clube Teste",
        sourceType: "regional"
      }
    ]
  });
});
it("apresenta noticias principais antes das secundarias", async () => {
  mockListClubNews.mockResolvedValue([]);

  mockListRegionalNewsByClub.mockResolvedValue([
    {
      id: 1,
      title: "Noticia secundaria recente",
      articleUrl: "https://exemplo.pt/secundaria",
      publishedAt: new Date("2026-12-23"),
      relevance: "secondary"
    },
    {
      id: 2,
      title: "Noticia principal antiga",
      articleUrl: "https://exemplo.pt/principal",
      publishedAt: new Date("2026-12-20"),
      relevance: "primary"
    }
  ]);

  const req = {
    query: { clubName: "Clube Teste" }
  } as unknown as Request;

  const res = createResponse();

  await getClubNews(req, res);

  const result = (res.json as jest.Mock).mock.calls[0][0];

  expect(result.articles.map((article: { title: string }) => article.title))
    .toEqual([
      "Noticia principal antiga",
      "Noticia secundaria recente"
    ]);
});
});