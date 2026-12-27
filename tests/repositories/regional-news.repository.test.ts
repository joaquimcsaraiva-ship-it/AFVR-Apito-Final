
const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: (...args: unknown[]) => mockQuery(...args)
  }
}));

import {
  saveRegionalNewsSource,
  saveRegionalNewsArticle,
  associateRegionalNewsWithClub,
  listActiveRegionalNewsSources,
  listRegionalNewsByClub
} from "../../src/repositories/regional-news.repository";

describe("regional-news.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejeita nome de fonte vazio", async () => {
    await expect(
      saveRegionalNewsSource("", "https://jornal.pt")
    ).rejects.toThrow("Nome da fonte regional inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("rejeita nome demasiado longo", async () => {
    await expect(
      saveRegionalNewsSource("A".repeat(181), "https://jornal.pt")
    ).rejects.toThrow("Nome da fonte regional inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("rejeita URL inválido", async () => {
    await expect(
      saveRegionalNewsSource("Jornal Regional", "ftp://jornal.pt")
    ).rejects.toThrow("URL da fonte regional inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("regista uma fonte regional", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ id: "12" }]
    });

    const id = await saveRegionalNewsSource(
      " Jornal Regional ",
      "https://jornal.pt"
    );

    expect(id).toBe(12);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "INSERT INTO regional_news_sources"
      ),
      ["Jornal Regional", "https://jornal.pt/"]
    );
  });

  it("utiliza ON CONFLICT para atualizar fontes existentes", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ id: "12" }]
    });

    await saveRegionalNewsSource(
      "Jornal Regional",
      "https://jornal.pt"
    );

    expect(mockQuery.mock.calls[0][0]).toContain(
      "ON CONFLICT (name)"
    );

    expect(mockQuery.mock.calls[0][0]).toContain(
      "DO UPDATE SET"
    );
  });
  it("rejeita título de notícia vazio", async () => {
    await expect(
      saveRegionalNewsArticle(
        1,
        "   ",
        "https://jornal.pt/noticia"
      )
    ).rejects.toThrow("Título da notícia inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });
  it("rejeita URL de notícia inválido", async () => {
    await expect(
      saveRegionalNewsArticle(
        1,
        "Notícia regional",
        "ftp://jornal.pt/noticia"
      )
    ).rejects.toThrow("URL da notícia inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });
  it("guarda um artigo regional", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ id: "25" }]
    });

    const id = await saveRegionalNewsArticle(
      1,
      " Notícia regional ",
      "https://jornal.pt/noticia",
      "Resumo da notícia",
      "desporto",
      new Date("2026-01-03")
    );

    expect(id).toBe(25);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "INSERT INTO regional_news_articles"
      ),
      [
        1,
        "https://jornal.pt/noticia",
        "Notícia regional",
        "Resumo da notícia",
        "desporto",
        new Date("2026-01-03")
      ]
    );
  });
  it("atualiza artigos existentes pelo URL", async () => {
    mockQuery.mockResolvedValue({
      rows: [{ id: "25" }]
    });

    await saveRegionalNewsArticle(
      1,
      "Notícia regional",
      "https://jornal.pt/noticia"
    );

    expect(mockQuery.mock.calls[0][0]).toContain(
      "ON CONFLICT (article_url)"
    );

    expect(mockQuery.mock.calls[0][0]).toContain(
      "DO UPDATE SET"
    );

    expect(mockQuery.mock.calls[0][0]).toContain(
      "RETURNING id"
    );
  });
  it("rejeita identificador de fonte inválido", async () => {
    await expect(
      saveRegionalNewsArticle(
        0,
        "Notícia regional",
        "https://jornal.pt/noticia"
      )
    ).rejects.toThrow("Fonte regional inválida.");

    expect(mockQuery).not.toHaveBeenCalled();
  });
  it("rejeita identificador de artigo inválido", async () => {
    await expect(
      associateRegionalNewsWithClub(
        0,
        "Clube Teste"
      )
    ).rejects.toThrow("Identificador de artigo inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });
  it("rejeita nome de clube vazio", async () => {
    await expect(
      associateRegionalNewsWithClub(
        1,
        "   "
      )
    ).rejects.toThrow("Nome de clube inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });
  it("associa uma notícia regional a um clube", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: []
    });

    await associateRegionalNewsWithClub(
      25,
      " Clube Teste "
    );

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "INSERT INTO regional_news_clubs"
      ),
      [25, "Clube Teste", "primary"]
    );
  });
  it("atualiza a relevância de associações existentes", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 0,
      rows: []
    });

await associateRegionalNewsWithClub(
  25,
  "Clube Teste",
  "secondary"
);

expect(mockQuery.mock.calls[0][0]).toContain(
  "DO UPDATE SET"
);

expect(mockQuery.mock.calls[0][1]).toEqual([
  25,
  "Clube Teste",
  "secondary"
]);

  });
  it("lista fontes regionais ativas", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: "1",
          name: "Jornal Regional",
          website_url: "https://jornal.pt"
        },
        {
          id: "2",
          name: "Notícias de Trás-os-Montes",
          website_url: "https://noticias.pt"
        }
      ]
    });

    const sources = await listActiveRegionalNewsSources();

    expect(sources).toEqual([
      {
        id: 1,
        name: "Jornal Regional",
        websiteUrl: "https://jornal.pt"
      },
      {
        id: 2,
        name: "Notícias de Trás-os-Montes",
        websiteUrl: "https://noticias.pt"
      }
    ]);

    expect(mockQuery.mock.calls[0][0]).toContain(
      "WHERE active = TRUE"
    );
  });
  it("devolve lista vazia quando não existem fontes ativas", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    const sources = await listActiveRegionalNewsSources();

    expect(sources).toEqual([]);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });
  it("normaliza Vilar de Perdizes para o nome canónico", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: []
    });

    await associateRegionalNewsWithClub(
      25,
      "Vilar de Perdizes",
      "secondary"
    );

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "INSERT INTO regional_news_clubs"
      ),
      [25, "Gd Vilar Perdizes", "secondary"]
    );
  });
  it("normaliza Pedras Salgadas para o nome canónico", async () => {
    mockQuery.mockResolvedValue({
      rowCount: 1,
      rows: []
    });

    await associateRegionalNewsWithClub(
      25,
      "Pedras Salgadas",
      "secondary"
    );

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "INSERT INTO regional_news_clubs"
      ),
      [25, "Juv. Pedras Salgadas Adrc", "secondary"]
    );
  });
  it("consulta Pedras Salgadas pelo nome canónico", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    await listRegionalNewsByClub("Pedras Salgadas", 10);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "FROM regional_news_articles"
      ),
      ["Juv. Pedras Salgadas Adrc", 10]
    );
  });
  it("consulta Vilar de Perdizes pelo nome canónico", async () => {
    mockQuery.mockResolvedValue({
      rows: []
    });

    await listRegionalNewsByClub("Vilar de Perdizes", 10);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "FROM regional_news_articles"
      ),
      ["Gd Vilar Perdizes", 10]
    );
  });
});