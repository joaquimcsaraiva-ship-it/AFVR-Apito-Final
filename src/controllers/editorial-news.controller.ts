import type { Request, Response } from "express";

import {
  createEditorialDraftService,
  listEditorialArticlesService,
  updateEditorialDraftService,
  publishEditorialArticleService,
  unpublishEditorialArticleService,
  deleteEditorialDraftService
} from "../services/editorial-news.service";

export async function createEditorialDraftController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const input = req.body;

    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input)
    ) {
      res.status(400).json({
        message: "Dados da notícia inválidos."
      });
      return;
    }

    const author = process.env.ADMIN_USERNAME?.trim();

    if (!author) {
      res.status(500).json({
        message: "Administrador principal não configurado."
      });
      return;
    }

const id = await createEditorialDraftService({
  title: input.title,
  summary: input.summary,
  body: input.body,
  category: input.category,
  imageUrl: input.imageUrl,
  imageCaption: input.imageCaption,
  clubNames: input.clubNames,
  author
});

    res.status(201).json({
      id,
      status: "draft",
      message: "Rascunho criado com sucesso."
    });
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message.includes("obrigatório") ||
        error.message.includes("não pode exceder")
      ) {
        res.status(400).json({
          message: error.message
        });
        return;
      }
    }

    console.error("EDITORIAL_CREATE_ERROR", error);

    res.status(500).json({
      message: "Não foi possível criar o rascunho."
    });
  }
}

export async function listEditorialArticlesController(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const articles = await listEditorialArticlesService();

    res.json({
      total: articles.length,
      articles
    });
  } catch (error) {
    console.error("EDITORIAL_LIST_ERROR", error);

    res.status(500).json({
      message: "Não foi possível consultar as notícias editoriais."
    });
  }
}
export async function updateEditorialDraftController(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({
      message: "Identificador da notícia inválido."
    });
    return;
  }

  const input = req.body;

  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    res.status(400).json({
      message: "Dados da notícia inválidos."
    });
    return;
  }

  try {
const updated = await updateEditorialDraftService(
  id,
{
  title: input.title,
  summary: input.summary,
  body: input.body,
  category: input.category,
  imageUrl: input.imageUrl,
  imageCaption: input.imageCaption,
  clubNames: input.clubNames,
  author: ""
}
);

    if (!updated) {
      res.status(404).json({
        message: "Rascunho não encontrado ou não editável."
      });
      return;
    }

    res.json({
      id,
      status: "draft",
      message: "Rascunho atualizado com sucesso."
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (
        error.message.includes("obrigatório") ||
        error.message.includes("não pode exceder")
      )
    ) {
      res.status(400).json({
        message: error.message
      });
      return;
    }

    console.error("EDITORIAL_UPDATE_ERROR", error);

    res.status(500).json({
      message: "Não foi possível atualizar o rascunho."
    });
  }
}
export async function publishEditorialArticleController(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({
      message: "Identificador da notícia inválido."
    });
    return;
  }

  try {
    const published = await publishEditorialArticleService(id);

    if (!published) {
      res.status(404).json({
        message: "Rascunho não encontrado ou já publicado."
      });
      return;
    }

    res.json({
      id,
      status: "published",
      message: "Notícia publicada com sucesso."
    });
  } catch (error) {
    console.error("EDITORIAL_PUBLISH_ERROR", error);

    res.status(500).json({
      message: "Não foi possível publicar a notícia."
    });
  }
}

export async function unpublishEditorialArticleController(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({
      message: "Identificador da notícia inválido."
    });
    return;
  }

  try {
    const unpublished = await unpublishEditorialArticleService(id);

    if (!unpublished) {
      res.status(404).json({
        message: "Notícia não encontrada ou não publicada."
      });
      return;
    }

    res.json({
      id,
      status: "draft",
      message: "Notícia retirada de publicação."
    });
  } catch (error) {
    console.error("EDITORIAL_UNPUBLISH_ERROR", error);

    res.status(500).json({
      message: "Não foi possível retirar a notícia de publicação."
    });
  }
}
export async function deleteEditorialDraftController(
  req: Request,
  res: Response
): Promise<void> {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({
      message: "Identificador da notícia inválido."
    });
    return;
  }

  try {
    const deleted = await deleteEditorialDraftService(id);

    if (!deleted) {
      res.status(404).json({
        message: "Rascunho não encontrado ou não eliminável."
      });
      return;
    }

    res.json({
      id,
      message: "Rascunho eliminado com sucesso."
    });
  } catch (error) {
    console.error("EDITORIAL_DELETE_ERROR", error);

    res.status(500).json({
      message: "Não foi possível eliminar o rascunho."
    });
  }
}