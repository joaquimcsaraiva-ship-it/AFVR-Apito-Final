const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import {
  listClubNews
} from "../../src/repositories/club-news.repository";

describe("club-news.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejeita nome de clube vazio", async () => {
    const result = await listClubNews(" ");

    expect(result).toEqual([]);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("rejeita nome demasiado longo", async () => {
    const result = await listClubNews("A".repeat(181));

    expect(result).toEqual([]);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("consulta artigos do clube com parametros seguros", async () => {
    mockQuery.mockResolvedValue({ rows: [] });

    await listClubNews(" Clube Teste ", 10);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "LOWER(TRIM(s.club_name)) = LOWER($1)"
      ),
      ["Clube Teste", 10]
    );
  });

  it("limita o numero maximo de artigos", async () => {
    mockQuery.mockResolvedValue({ rows: [] });

    await listClubNews("Clube Teste", 100);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.any(String),
      ["Clube Teste", 30]
    );
  });

  it("ordena artigos por data", async () => {
    mockQuery.mockResolvedValue({ rows: [] });

    await listClubNews("Clube Teste");

    const sql = mockQuery.mock.calls[0][0];

    expect(sql).toContain(
      "a.published_at DESC NULLS LAST"
    );

    expect(sql).toContain(
      "a.scraped_at DESC"
    );
  });

  it("converte os resultados corretamente", async () => {
    mockQuery.mockResolvedValue({
      rows: [{
        id: 5,
        club_name: "Clube Teste",
        title: "Notícia de teste",
        summary: "Resumo da notícia",
        category: "news",
        article_url: "https://example.invalid/noticia",
        published_at: null,
        scraped_at: "2026-01-01T12:00:00Z"
      }]
    });

    const result = await listClubNews("Clube Teste");

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(5);
    expect(result[0].clubName).toBe("Clube Teste");
    expect(result[0].title).toBe("Notícia de teste");
    expect(result[0].publishedAt).toBeNull();
    expect(result[0].scrapedAt).toBeInstanceOf(Date);
  });
});