import {
  createEditorialDraft,
  createEditorialDraftWithClubs,
  listEditorialArticles,
  listPublishedEditorialArticles,
  listPublishedEditorialArticlesByClub,
  replaceEditorialArticleClubs,
  getPublishedEditorialArticleById,
  updateEditorialDraft,
  updateEditorialDraftWithClubs,
  publishEditorialArticle,
  unpublishEditorialArticle,
  deleteEditorialDraft,
  type CreateEditorialArticleInput,
  type UpdateEditorialDraftInput
  } from "../repositories/editorial-news.repository";

export interface EditorialDraftInput {
  title: string;
  summary?: string | null;
  body: string;
  category?: string | null;
  clubNames?: string[];
  author: string;
  imageUrl?: string | null;
  imageCaption?: string | null;
}

function validateText(
  value: unknown,
  field: string,
  maxLength: number,
  required = false
): string {
  if (typeof value !== "string") {
    if (required) {
      throw new Error(`${field} é obrigatório.`);
    }

    return "";
  }

  const normalized = value.trim();

  if (required && !normalized) {
    throw new Error(`${field} é obrigatório.`);
  }

  if (normalized.length > maxLength) {
    throw new Error(
      `${field} não pode exceder ${maxLength} caracteres.`
    );
  }

  return normalized;
}
function validateImageUrl(
  value: unknown
): string | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new Error("Endereço da fotografia inválido.");
  }

  const normalized = value.trim();

  if (normalized.length > 2000) {
    throw new Error("Endereço da fotografia demasiado longo.");
  }

  let parsed: URL;

  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error("Endereço da fotografia inválido.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("A fotografia deve utilizar HTTPS.");
  }
const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();

if (!cloudName) {
  throw new Error("Cloudinary não configurado.");
}

const expectedPrefix =
  `/${cloudName}/image/upload/`;

const imagePath = parsed.pathname;

const pathWithoutVersion = imagePath
  .startsWith(expectedPrefix)
    ? imagePath.slice(expectedPrefix.length)
        .replace(/^v[0-9]+\//, "")
    : "";

const validEditorialPath =
  pathWithoutVersion.startsWith(
    "afvr-apito-final/editorial/"
  );

if (
  parsed.hostname !== "res.cloudinary.com" ||
  !validEditorialPath
) {
  throw new Error(
    "A fotografia deve pertencer ao Cloudinary do AFVR Apito Final."
  );
}

  return normalized;
}
export async function createEditorialDraftService(
  input: EditorialDraftInput
): Promise<number> {
  const title = validateText(
    input.title,
    "Título",
    250,
    true
  );

  const body = validateText(
    input.body,
    "Texto",
    50000,
    true
  );

  const author = validateText(
    input.author,
    "Autor",
    180,
    true
  );

  const summary = validateText(
    input.summary,
    "Resumo",
    1000
  );

  const category = validateText(
    input.category,
    "Categoria",
    80
  );
const imageUrl = validateImageUrl(input.imageUrl);

const imageCaption = validateText(
  input.imageCaption,
  "Legenda da fotografia",
  250
);
const article: CreateEditorialArticleInput = {
  title,
  body,
  author,
  summary: summary || null,
  category: category || null,
  imageUrl,
  imageCaption: imageCaption || null
};

  if (input.clubNames !== undefined) {
  if (!Array.isArray(input.clubNames)) {
    throw new Error("Lista de clubes inválida.");
  }

  if (
    input.clubNames.some(
      name =>
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 180
    )
  ) {
    throw new Error("Nome de clube inválido.");
  }

  return createEditorialDraftWithClubs(
    article,
    input.clubNames
  );
}

return createEditorialDraft(article);
}

export async function listEditorialArticlesService() {
  return listEditorialArticles();
}
export async function updateEditorialDraftService(
  id: number,
  input: EditorialDraftInput
): Promise<boolean> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Identificador da notícia inválido.");
  }

  const title = validateText(
    input.title,
    "Título",
    250,
    true
  );

  const body = validateText(
    input.body,
    "Texto",
    50000,
    true
  );

  const summary = validateText(
    input.summary,
    "Resumo",
    1000
  );

  const category = validateText(
    input.category,
    "Categoria",
    80
  );

const imageUrl =
  input.imageUrl === undefined || input.imageUrl === null
    ? null
    : input.imageUrl.trim() === ""
      ? ""
      : validateImageUrl(input.imageUrl);

const imageCaption =
  input.imageCaption === undefined || input.imageCaption === null
    ? null
    : validateText(
        input.imageCaption,
        "Legenda da fotografia",
        250
      );

const article: UpdateEditorialDraftInput = {
  title,
  body,
  summary: summary || null,
  category: category || null,
  imageUrl,
  imageCaption
};

  if (input.clubNames !== undefined) {
  if (!Array.isArray(input.clubNames)) {
    throw new Error("Lista de clubes inválida.");
  }

  if (
    input.clubNames.some(
      name =>
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 180
    )
  ) {
    throw new Error("Nome de clube inválido.");
  }

  return updateEditorialDraftWithClubs(
    id,
    article,
    input.clubNames
  );
}

return updateEditorialDraft(id, article);
}
export async function publishEditorialArticleService(
  id: number
): Promise<boolean> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Identificador da notícia inválido.");
  }

  return publishEditorialArticle(id);
}

export async function unpublishEditorialArticleService(
  id: number
): Promise<boolean> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Identificador da notícia inválido.");
  }

  return unpublishEditorialArticle(id);
}
export async function listPublishedEditorialArticlesService(
  limit = 20
) {
  return listPublishedEditorialArticles(limit);
}
export async function listPublishedEditorialArticlesByClubService(
  clubName: string,
  limit = 10
) {
  const normalizedClubName = clubName.trim();

  if (!normalizedClubName) {
    throw new Error("Nome do clube obrigatório.");
  }

  return listPublishedEditorialArticlesByClub(
    normalizedClubName,
    limit
  );
}
export async function getPublishedEditorialArticleByIdService(
  id: number
) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Identificador da notícia inválido.");
  }

  return getPublishedEditorialArticleById(id);
}
export async function deleteEditorialDraftService(
  id: number
): Promise<boolean> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Identificador da notícia inválido.");
  }

  return deleteEditorialDraft(id);
}
export async function replaceEditorialArticleClubsService(
  articleId: number,
  clubNames: string[]
): Promise<void> {
  if (!Number.isSafeInteger(articleId) || articleId <= 0) {
    throw new Error("Identificador da notícia inválido.");
  }

  if (!Array.isArray(clubNames)) {
    throw new Error("Lista de clubes inválida.");
  }

  if (
    clubNames.some(
      name =>
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 180
    )
  ) {
    throw new Error("Nome de clube inválido.");
  }

  await replaceEditorialArticleClubs(
    articleId,
    clubNames
  );
}