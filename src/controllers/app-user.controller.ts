import type { Request, Response } from "express";

import {
  registerUser,
  UserRegistrationError
} from "../services/app-user.service";
export async function register(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const user = await registerUser({
      name: req.body?.name,
      email: req.body?.email,
      password: req.body?.password
    });

    res.status(201).json({
      message: "Registo recebido. Aguarde aprovação administrativa.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status
      }
    });
  } catch (error) {
    if (error instanceof UserRegistrationError) {
      res.status(400).json({
        message: error.message
      });
      return;
    }

    console.error("APP_USER_REGISTER_ERROR", error);

    res.status(500).json({
      message: "Não foi possível concluir o registo."
    });
  }
}