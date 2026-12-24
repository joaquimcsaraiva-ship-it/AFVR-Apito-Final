import type {
  Request,
  Response
} from "express";

import {
  findPendingUsers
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