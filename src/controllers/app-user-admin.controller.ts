import type {
  Request,
  Response
} from "express";

import {
  findPendingUsers,
  approvePendingUser,
  rejectPendingUser,
  suspendApprovedUser,
  getUserRegistrationStats,
  listRegisteredUsers,
  listUserAuditHistory
} from "../repositories/app-user.repository";

export async function getPendingUsers(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const users = await findPendingUsers();

    res.status(200).json({
      users
    });
  } catch (error) {
    console.error("APP_USER_PENDING_LIST_ERROR", error);

    res.status(503).json({
      message: "Nao foi possivel consultar os pedidos pendentes."
    });
  }
}
export async function approveUser(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = req.params.id;

  if (
    typeof rawId !== "string" ||
    !/^[1-9]\d*$/.test(rawId)
  ) {
    res.status(400).json({
      message: "Identificador de utilizador invalido."
    });
    return;
  }

  const userId = Number(rawId);

  if (!Number.isSafeInteger(userId)) {
    res.status(400).json({
      message: "Identificador de utilizador invalido."
    });
    return;
  }
  const mainAdmin = process.env.ADMIN_USERNAME;

  if (
    typeof mainAdmin !== "string" ||
    mainAdmin.trim().length === 0 ||
    mainAdmin.length > 180 ||
    mainAdmin === process.env.PLAY_REVIEW_USERNAME
  ) {
    res.status(403).json({
      message: "Administrador principal nao configurado."
    });
    return;
  }

   try {
    const user = await approvePendingUser(
      userId,
      mainAdmin
    );

    if (!user) {
      res.status(409).json({
        message: "Pedido inexistente ou ja decidido."
      });
      return;
    }

    res.status(200).json({
      message: "Utilizador aprovado com sucesso.",
      user
    });
  } catch (error) {
    console.error("APP_USER_APPROVAL_ERROR", error);

    res.status(503).json({
      message: "Nao foi possivel aprovar o utilizador."
    });
  }
}

export async function rejectUser(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = req.params.id;

  if (
    typeof rawId !== "string" ||
    !/^[1-9]\d*$/.test(rawId)
  ) {
    res.status(400).json({
      message: "Identificador de utilizador invalido."
    });
    return;
  }

  const userId = Number(rawId);

  if (!Number.isSafeInteger(userId)) {
    res.status(400).json({
      message: "Identificador de utilizador invalido."
    });
    return;
  }

  const mainAdmin = process.env.ADMIN_USERNAME;
  if (
    typeof mainAdmin !== "string" ||
    mainAdmin.trim().length === 0 ||
    mainAdmin.length > 180 ||
    mainAdmin === process.env.PLAY_REVIEW_USERNAME
  ) {
    res.status(403).json({
      message: "Administrador principal nao configurado."
    });
    return;
  }
  try {
    const user = await rejectPendingUser(
      userId,
      mainAdmin
    );

    if (!user) {
      res.status(409).json({
        message: "Pedido inexistente ou ja decidido."
      });
      return;
    }

    res.status(200).json({
      message: "Pedido de registo rejeitado com sucesso.",
      user
    });
  } catch (error) {
    console.error("APP_USER_REJECTION_ERROR", error);

    res.status(503).json({
      message: "Nao foi possivel rejeitar o pedido."
    });
  }
}
export async function suspendUser(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = req.params.id;

  if (
    typeof rawId !== "string" ||
    !/^[1-9]\d*$/.test(rawId)
  ) {
    res.status(400).json({
      message: "Identificador de utilizador invalido."
    });
    return;
  }

  const userId = Number(rawId);

  if (!Number.isSafeInteger(userId)) {
    res.status(400).json({
      message: "Identificador de utilizador invalido."
    });
    return;
  }
  const mainAdmin = process.env.ADMIN_USERNAME;

  if (
    typeof mainAdmin !== "string" ||
    mainAdmin.trim().length === 0 ||
    mainAdmin.length > 180 ||
    mainAdmin === process.env.PLAY_REVIEW_USERNAME
  ) {
    res.status(403).json({
      message: "Administrador principal nao configurado."
    });
    return;
  }
  try {
    const user = await suspendApprovedUser(
      userId,
      mainAdmin
    );

    if (!user) {
      res.status(409).json({
        message: "Utilizador inexistente ou nao aprovado."
      });
      return;
    }

    res.status(200).json({
      message: "Utilizador suspenso com sucesso.",
      user
    });
  } catch (error) {
    console.error("APP_USER_SUSPENSION_ERROR", error);

    res.status(503).json({
      message: "Nao foi possivel suspender o utilizador."
    });
  }
}
export async function getUserStats(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const stats = await getUserRegistrationStats();

    res.status(200).json(stats);
  } catch (error) {
    console.error("APP_USER_STATS_ERROR", error);

    res.status(503).json({
      message: "Não foi possível consultar as estatísticas."
    });
  }
}
export async function getRegisteredUsers(
  _req: Request,
  res: Response
): Promise<void> {
  try {
const users = await listRegisteredUsers();

    res.status(200).json({
      total: users.length,
      users
    });
  } catch (error) {
    console.error("APP_USER_LIST_ERROR", error);

    res.status(503).json({
      message: "Não foi possível consultar os utilizadores."
    });
  }
}
export async function getUserAuditHistory(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const history = await listUserAuditHistory(50);

    res.status(200).json({
      total: history.length,
      history
    });
  } catch (error) {
    console.error("APP_USER_AUDIT_HISTORY_ERROR", error);

    res.status(503).json({
      message: "Não foi possível consultar o histórico administrativo."
    });
  }
}