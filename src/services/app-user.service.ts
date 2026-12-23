import {
  createPasswordHash,
  verifyPassword
} from "./auth.service";

import {
  createPendingUser,
  findUserByEmail,
  type AppUser
} from "../repositories/app-user.repository";

export interface RegisterUserData {
  name: string;
  email: string;
  password: string;
}

export class UserRegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserRegistrationError";
  }
}
export function validateRegistrationData(
  data: RegisterUserData
): RegisterUserData {
  const name =
    typeof data?.name === "string"
      ? data.name.trim()
      : "";

  const email =
    typeof data?.email === "string"
      ? data.email.trim().toLowerCase()
      : "";

  const password =
    typeof data?.password === "string"
      ? data.password
      : "";

  if (name.length < 2 || name.length > 180) {
    throw new UserRegistrationError(
      "O nome deve ter entre 2 e 180 caracteres."
    );
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new UserRegistrationError(
      "Indique um endereço de email válido."
    );
  }

  if (
    password.length < 12 ||
    password.length > 200
  ) {
    throw new UserRegistrationError(
      "A palavra-passe deve ter entre 12 e 200 caracteres."
    );
  }

  return {
    name,
    email,
    password
  };
}
export async function registerUser(
  data: RegisterUserData
): Promise<AppUser> {
  const validated = validateRegistrationData(data);

  const passwordHash = createPasswordHash(
    validated.password
  );

  let user: AppUser;

  try {
    user = await createPendingUser({
      name: validated.name,
      email: validated.email,
      passwordHash
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "23505" &&
      "constraint" in error &&
      error.constraint === "idx_app_users_email_unique"
    ) {
      throw new UserRegistrationError(
        "Este endereço de email já está registado."
      );
    }

    throw error;
  }

  if (user.status !== "pending") {
    throw new Error(
      "REGISTO_BLOQUEADO: estado inicial inesperado."
    );
  }

  return user;
}
export interface LoginUserData {
  email: string;
  password: string;
}

export async function loginUser(
  data: LoginUserData
): Promise<AppUser | null> {
  const email =
    typeof data?.email === "string"
      ? data.email.trim().toLowerCase()
      : "";

  const password =
    typeof data?.password === "string"
      ? data.password
      : "";

  if (
    !email ||
    email.length > 254 ||
    !password ||
    password.length > 200
  ) {
    return null;
  }

  const credentials = await findUserByEmail(email);

  if (!credentials) {
    return null;
  }

  const validPassword = verifyPassword(
    password,
    credentials.passwordHash
  );

  if (!validPassword) {
    return null;
  }

  if (credentials.user.status !== "approved") {
    return null;
  }

  return credentials.user;
}
