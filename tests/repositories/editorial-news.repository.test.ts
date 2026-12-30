const mockQuery = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    query: mockQuery
  }
}));

import {
  updateEditorialDraft
} from "../../src/repositories/editorial-news.repository";

describe("editorial-news.repository", () => {
  const baseInput = {
    title: "Notícia AFVR",
    summary: "Resumo",
    body: "Texto da notícia",
    category: "Clubes"
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockQuery.mockResolvedValue({ rowCount: 1 });
  });

  it("preserva a fotografia quando não é alterada", async () => {
    const result = await updateEditorialDraft(1, baseInput);

    expect(result).toBe(true);

    const [sql, params] = mockQuery.mock.calls[0];

    expect(sql).toContain(
      "WHEN $6::text IS NULL THEN image_url"
    );

    expect(params[5]).toBeNull();
    expect(params[6]).toBeNull();
  });

  it("substitui a fotografia quando recebe novo URL", async () => {
    const imageUrl =
      "https://res.cloudinary.com/teste/image/upload/v1/afvr-apito-final/editorial/foto.webp";

    await updateEditorialDraft(1, {
      ...baseInput,
      imageUrl,
      imageCaption: "Fotografia do jogo"
    });

    const [, params] = mockQuery.mock.calls[0];

    expect(params[5]).toBe(imageUrl);
    expect(params[6]).toBe("Fotografia do jogo");
  });

  it("remove a fotografia apenas quando solicitado", async () => {
    await updateEditorialDraft(1, {
      ...baseInput,
      imageUrl: "",
      imageCaption: ""
    });

    const [sql, params] = mockQuery.mock.calls[0];

    expect(sql).toContain(
      "ELSE NULLIF($6::text, '')"
    );

    expect(params[5]).toBe("");
    expect(params[6]).toBe("");
  });
});