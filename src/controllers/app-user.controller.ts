import type { Request, Response } from "express";

import {
  registerUser,
  loginUser,
  UserRegistrationError
} from "../services/app-user.service";

import {
  USER_COOKIE,
  USER_SESSION_SECONDS,
  createUserToken
} from "../services/app-user-session.service";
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
export async function login(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const user = await loginUser({
      email: req.body?.email,
      password: req.body?.password
    });

    if (!user) {
      res.status(401).json({
        message: "Credenciais invalidas ou conta nao aprovada."
      });
      return;
    }

    const token = createUserToken(user.id);

    const secure = req.secure ? "; Secure" : "";

    res.setHeader(
      "Set-Cookie",
      `${USER_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict${secure}; Max-Age=${USER_SESSION_SECONDS}`
    );

    res.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status
      }
    });
  } catch (error) {
    console.error("APP_USER_LOGIN_ERROR", error);

    res.status(500).json({
      message: "Nao foi possivel iniciar sessao."
    });
  }
}