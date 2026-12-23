import {
  createUserToken,
  verifyUserToken
} from "../../src/services/app-user-session.service";

import {
  isValidAdminToken
} from "../../src/services/auth.service";

describe("app-user-session.service", () => {
  const originalSecret = process.env.AUTH_TOKEN_SECRET;

  beforeEach(() => {
    process.env.AUTH_TOKEN_SECRET =
      "segredo-ficticio-exclusivo-para-testes";
  });

  afterAll(() => {
    if (originalSecret === undefined) {
      delete process.env.AUTH_TOKEN_SECRET;
    } else {
      process.env.AUTH_TOKEN_SECRET = originalSecret;
    }
  });
  it("cria e valida um token de utilizador", () => {
    const token = createUserToken(123);

    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);

    const userId = verifyUserToken(token);

    expect(userId).toBe(123);
  });
  it("rejeita identificadores de utilizador invalidos", () => {
    const invalidIds = [
      0,
      -1,
      1.5,
      NaN,
      Infinity,
      Number.MAX_SAFE_INTEGER + 1
    ];

    for (const userId of invalidIds) {
      expect(() => createUserToken(userId)).toThrow(
        "Identificador de utilizador invalido."
      );
    }
  });
  it("rejeita tokens com assinatura adulterada", () => {
    const token = createUserToken(123);

    const parts = token.split(".");

    const signature = parts[2];

    const alteredSignature =
      signature.slice(0, -1) +
      (signature.endsWith("A") ? "B" : "A");

    const alteredToken = [
      parts[0],
      parts[1],
      alteredSignature
    ].join(".");

    expect(verifyUserToken(alteredToken)).toBeNull();
  });
  it("rejeita tokens expirados", () => {
    jest.useFakeTimers();

    try {
      jest.setSystemTime(
        new Date("2026-01-01T12:00:00Z")
      );

      const token = createUserToken(123);

      expect(verifyUserToken(token)).toBe(123);

      jest.advanceTimersByTime(24 * 60 * 60 * 1000);

      expect(verifyUserToken(token)).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
  it("nao aceita tokens de utilizador como administrativos", () => {
    const token = createUserToken(123);

    expect(verifyUserToken(token)).toBe(123);

    expect(isValidAdminToken(token)).toBe(false);
  });
});
