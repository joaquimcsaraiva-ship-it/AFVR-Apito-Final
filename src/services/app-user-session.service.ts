import {
  createHmac,
  timingSafeEqual
} from "node:crypto";

export const USER_COOKIE = "afvr_user";

export const USER_SESSION_SECONDS = 24 * 60 * 60;
export function createUserToken(userId: number): string {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error("Identificador de utilizador invalido.");
  }

  const secret = process.env.AUTH_TOKEN_SECRET;

  if (!secret) {
    throw new Error("Autenticacao de utilizadores nao configurada.");
  }

  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(
    JSON.stringify({
      alg: "HS256",
      typ: "JWT"
    })
  ).toString("base64url");

  const payload = Buffer.from(
    JSON.stringify({
      sub: String(userId),
      role: "user",
      iat: now,
      exp: now + USER_SESSION_SECONDS
    })
  ).toString("base64url");

  const body = `${header}.${payload}`;

  const signature = createHmac("sha256", secret)
    .update(body)
    .digest("base64url");

  return `${body}.${signature}`;
}
export function verifyUserToken(token: string): number | null {
  const secret = process.env.AUTH_TOKEN_SECRET;

  if (!secret || typeof token !== "string") {
    return null;
  }

  try {
    const parts = token.split(".");

    if (parts.length !== 3) {
      return null;
    }

    const [headerPart, payloadPart, signaturePart] = parts;

    if (!headerPart || !payloadPart || !signaturePart) {
      return null;
    }

    const header = JSON.parse(
      Buffer.from(headerPart, "base64url").toString("utf8")
    ) as { alg?: string; typ?: string };

    if (header.alg !== "HS256" || header.typ !== "JWT") {
      return null;
    }

    const body = `${headerPart}.${payloadPart}`;

    const expected = createHmac("sha256", secret)
      .update(body)
      .digest();

    const supplied = Buffer.from(signaturePart, "base64url");

    if (supplied.toString("base64url") !== signaturePart) {
      return null;
    }

    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8")
    ) as {
      sub?: string;
      role?: string;
      iat?: number;
      exp?: number;
    };

    const userId = Number(payload.sub);
    const now = Math.floor(Date.now() / 1000);

    if (
      payload.role !== "user" ||
      typeof payload.sub !== "string" ||
      !/^[1-9]\d*$/.test(payload.sub) ||
      !Number.isSafeInteger(userId) ||
      typeof payload.iat !== "number" ||
      !Number.isSafeInteger(payload.iat) ||
      payload.iat > now ||
      typeof payload.exp !== "number" ||
      !Number.isSafeInteger(payload.exp) ||
      payload.exp <= now ||
      payload.exp <= payload.iat ||
      payload.exp - payload.iat > USER_SESSION_SECONDS
    ) {
      return null;
    }

    return userId;
  } catch {
    return null;
  }
}