import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  isValidAdminToken,
  readAdminToken
} from "../services/auth.service";

export function requireMainAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = readAdminToken(req.headers.cookie);

  if (!token || !isValidAdminToken(token)) {
    res.status(401).json({
      message: "Autenticacao administrativa necessaria."
    });
    return;
  }

  const mainAdmin = process.env.ADMIN_USERNAME;

  if (!mainAdmin) {
    res.status(403).json({
      message: "Acesso nao autorizado."
    });
    return;
  }

  try {
    const payloadPart = token.split(".")[1];

    if (!payloadPart) {
      res.status(403).json({
        message: "Acesso nao autorizado."
      });
      return;
    }

    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    ) as { sub?: string; role?: string };

    if (
      payload.role !== "admin" ||
      payload.sub !== mainAdmin ||
      mainAdmin === process.env.PLAY_REVIEW_USERNAME
    ) {
      res.status(403).json({
        message: "Acesso exclusivo ao administrador principal."
      });
      return;
    }

    res.locals.mainAdminUsername = payload.sub;
    next();
  } catch {
    res.status(403).json({
      message: "Acesso nao autorizado."
    });
  }
}