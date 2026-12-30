import {
  createEditorialDraftService
} from "../../src/services/editorial-news.service";

const mockCreateDraft = jest.fn();

jest.mock(
  "../../src/repositories/editorial-news.repository",
  () => ({
    createEditorialDraft: (...args: unknown[]) =>
      mockCreateDraft(...args),
    listEditorialArticles: jest.fn()
  })
);

describe("editorial-news.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateDraft.mockResolvedValue(1);
  });

  const validInput = {
    title: "Notícia de teste",
    body: "Conteúdo da notícia",
    author: "AFVR Apito Final"
  };

  it("rejeita título vazio", async () => {
    await expect(
      createEditorialDraftService({
        ...validInput,
        title: " "
      })
    ).rejects.toThrow("Título é obrigatório.");

    expect(mockCreateDraft).not.toHaveBeenCalled();
  });

  it("rejeita texto vazio", async () => {
    await expect(
      createEditorialDraftService({
        ...validInput,
        body: ""
      })
    ).rejects.toThrow("Texto é obrigatório.");

    expect(mockCreateDraft).not.toHaveBeenCalled();
  });

  it("rejeita título acima de 250 caracteres", async () => {
    await expect(
      createEditorialDraftService({
        ...validInput,
        title: "A".repeat(251)
      })
    ).rejects.toThrow(
      "Título não pode exceder 250 caracteres."
    );

    expect(mockCreateDraft).not.toHaveBeenCalled();
  });

  it("rejeita texto acima de 50000 caracteres", async () => {
    await expect(
      createEditorialDraftService({
        ...validInput,
        body: "A".repeat(50001)
      })
    ).rejects.toThrow(
      "Texto não pode exceder 50000 caracteres."
    );

    expect(mockCreateDraft).not.toHaveBeenCalled();
  });

  it("normaliza os campos antes de guardar", async () => {
    await createEditorialDraftService({
      title: "  Notícia AFVR  ",
      body: "  Texto da notícia  ",
      summary: "  Resumo  ",
      category: "  Clubes  ",
      author: "  AFVR Apito Final  "
    });

expect(mockCreateDraft).toHaveBeenCalledWith({
  title: "Notícia AFVR",
  body: "Texto da notícia",
  summary: "Resumo",
  category: "Clubes",
  author: "AFVR Apito Final",
  imageUrl: null,
  imageCaption: null
});
  });

  it("cria rascunho válido", async () => {
    const id = await createEditorialDraftService(validInput);

    expect(id).toBe(1);
    expect(mockCreateDraft).toHaveBeenCalledTimes(1);
  });
});