const mockListSources = jest.fn();
const mockListDistinctTeamNames = jest.fn();
const mockFetchWebsite = jest.fn();
const mockExtractCandidates = jest.fn();
const mockIdentifyClubs = jest.fn();
const mockSaveArticle = jest.fn();
const mockAssociateClub = jest.fn();

jest.mock("../../src/services/club-fetch.service", () => ({
  fetchWebsiteContent: (...args: unknown[]) =>
    mockFetchWebsite(...args)
}));

jest.mock("../../src/services/regional-news-parser.service", () => ({
  extractRegionalNewsCandidates: (...args: unknown[]) =>
    mockExtractCandidates(...args),
  identifyClubsInRegionalNews: (...args: unknown[]) =>
    mockIdentifyClubs(...args)
}));

jest.mock("../../src/repositories/regional-news.repository", () => ({
  listActiveRegionalNewsSources: (...args: unknown[]) =>
    mockListSources(...args),
  saveRegionalNewsArticle: (...args: unknown[]) =>
    mockSaveArticle(...args),
  associateRegionalNewsWithClub: (...args: unknown[]) =>
    mockAssociateClub(...args)
}));

jest.mock("../../src/repositories/result.repository", () => ({
  listDistinctTeamNames: (...args: unknown[]) =>
    mockListDistinctTeamNames(...args)
}));

import {
  syncRegionalNews
} from "../../src/services/regional-news-sync.service";

describe("regional-news-sync.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockListSources.mockResolvedValue([]);
    mockFetchWebsite.mockResolvedValue("");
    mockExtractCandidates.mockReturnValue([]);
    mockIdentifyClubs.mockReturnValue([]);
    mockSaveArticle.mockResolvedValue(1);
    mockAssociateClub.mockResolvedValue(undefined);
    mockListDistinctTeamNames.mockResolvedValue([]);

  });

  it("não processa artigos quando não existem fontes", async () => {
    const result = await syncRegionalNews(["GD Chaves"]);

    expect(result).toEqual({
      sourcesProcessed: 0,
      articlesSaved: 0,
      associationsSaved: 0
    });

    expect(mockFetchWebsite).not.toHaveBeenCalled();
    expect(mockSaveArticle).not.toHaveBeenCalled();
    expect(mockAssociateClub).not.toHaveBeenCalled();
  });
  it("guarda uma notícia regional e associa ao clube", async () => {
    mockListSources.mockResolvedValue([
      {
        id: 1,
        name: "Jornal Regional",
        websiteUrl: "https://jornal.pt"
      }
    ]);

    mockFetchWebsite.mockResolvedValue("<html></html>");

    mockExtractCandidates.mockReturnValue([
      {
        title: "GD Chaves conquista vitória importante",
        articleUrl: "https://jornal.pt/noticia",
        publishedAt: new Date("2026-01-03")
      }
    ]);

    mockIdentifyClubs.mockReturnValue(["GD Chaves"]);
    mockSaveArticle.mockResolvedValue(25);

    const result = await syncRegionalNews(["GD Chaves"]);

    expect(mockFetchWebsite).toHaveBeenCalledWith(
      "https://jornal.pt"
    );

    expect(mockSaveArticle).toHaveBeenCalledWith(
      1,
      "GD Chaves conquista vitória importante",
      "https://jornal.pt/noticia",
      null,
      "futebol",
      new Date("2026-01-03")
    );

    expect(mockAssociateClub).toHaveBeenCalledWith(
      25,
      "GD Chaves"
    );

    expect(result).toEqual({
      sourcesProcessed: 1,
      articlesSaved: 1,
      associationsSaved: 1
    });
  });
  it("continua a sincronização quando uma fonte falha", async () => {
    mockListSources.mockResolvedValue([
      {
        id: 1,
        name: "Jornal Indisponível",
        websiteUrl: "https://jornal1.pt"
      },
      {
        id: 2,
        name: "Jornal Regional",
        websiteUrl: "https://jornal2.pt"
      }
    ]);

    mockFetchWebsite
      .mockRejectedValueOnce(new Error("Fonte indisponível"))
      .mockResolvedValueOnce("<html></html>");

    mockExtractCandidates.mockReturnValue([
      {
        title: "GD Chaves conquista vitória importante",
        articleUrl: "https://jornal2.pt/noticia",
        publishedAt: new Date("2026-01-03")
      }
    ]);

    mockIdentifyClubs.mockReturnValue(["GD Chaves"]);
    mockSaveArticle.mockResolvedValue(25);

    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      const result = await syncRegionalNews(["GD Chaves"]);

      expect(mockFetchWebsite).toHaveBeenCalledTimes(2);

      expect(mockSaveArticle).toHaveBeenCalledTimes(1);

      expect(result).toEqual({
        sourcesProcessed: 2,
        articlesSaved: 1,
        associationsSaved: 1
      });

      expect(consoleError).toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });
  it("obtém automaticamente os nomes dos clubes", async () => {
    mockListDistinctTeamNames.mockResolvedValue([
      "GD Chaves",
      "SC Vila Real"
    ]);

    mockListSources.mockResolvedValue([
      {
        id: 1,
        name: "Jornal Regional",
        websiteUrl: "https://jornal.pt"
      }
    ]);

    mockFetchWebsite.mockResolvedValue("<html></html>");

    mockExtractCandidates.mockReturnValue([
      {
        title: "GD Chaves conquista vitória importante",
        articleUrl: "https://jornal.pt/noticia",
        publishedAt: null
      }
    ]);

    mockIdentifyClubs.mockReturnValue(["GD Chaves"]);
    mockSaveArticle.mockResolvedValue(25);

    const result = await syncRegionalNews();

    expect(mockListDistinctTeamNames).toHaveBeenCalledTimes(1);

    expect(mockIdentifyClubs).toHaveBeenCalledWith(
      "GD Chaves conquista vitória importante",
      ["GD Chaves", "SC Vila Real"]
    );

    expect(result).toEqual({
      sourcesProcessed: 1,
      articlesSaved: 1,
      associationsSaved: 1
    });
  });

});