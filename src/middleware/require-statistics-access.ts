import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  isValidAdminToken,
  readAdminToken
} from "../services/auth.service";

import {
  USER_COOKIE,
  verifyUserToken
} from "../services/app-user-session.service";

import {
  findUserById
} from "../repositories/app-user.repository";
function readUserToken(
  cookieHeader: string | undefined
): string | null {
  const token = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) =>
      part.startsWith(`${USER_COOKIE}=`)
    )
    ?.slice(USER_COOKIE.length + 1);

  if (!token) {
    return null;
  }

  try {
    return decodeURIComponent(token);
  } catch {
    return null;
  }
}
export async function requireStatisticsAccess(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const adminToken = readAdminToken(req.headers.cookie);

  if (
    adminToken &&
    isValidAdminToken(adminToken)
  ) {
    next();
    return;
  }

  const userToken = readUserToken(req.headers.cookie);

  if (!userToken) {
    res.status(401).json({
      message: "Autenticacao necessaria para consultar estatisticas."
    });
    return;
  }

  const userId = verifyUserToken(userToken);

  if (userId === null) {
    res.status(401).json({
      message: "Sessao invalida ou expirada."
    });
    return;
  }

  try {
    const user = await findUserById(userId);

    if (!user || user.status !== "approved") {
      res.status(403).json({
        message: "Acesso as estatisticas nao autorizado."
      });
      return;
    }

    next();
  } catch (error) {
    console.error("STATISTICS_ACCESS_ERROR", error);

    res.status(503).json({
      message: "Nao foi possivel validar o acesso."
    });
  }
}