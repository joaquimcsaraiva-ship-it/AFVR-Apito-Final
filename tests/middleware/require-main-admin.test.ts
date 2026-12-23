import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  requireMainAdmin
} from "../../src/middleware/require-main-admin";

import {
  createAdminToken,
  createPasswordHash
} from "../../src/services/auth.service";

describe("requireMainAdmin", () => {
  const originalAdminUsername =
    process.env.ADMIN_USERNAME;

  const originalReviewUsername =
    process.env.PLAY_REVIEW_USERNAME;

  const originalSecret =
    process.env.AUTH_TOKEN_SECRET;

  beforeEach(() => {
    process.env.ADMIN_USERNAME = "admin-test";
    process.env.PLAY_REVIEW_USERNAME = "googleplayreview";
    process.env.AUTH_TOKEN_SECRET =
      "test-only-signing-secret-with-sufficient-length";
  });

  afterAll(() => {
    if (originalAdminUsername === undefined) {
      delete process.env.ADMIN_USERNAME;
    } else {
      process.env.ADMIN_USERNAME = originalAdminUsername;
    }

    if (originalReviewUsername === undefined) {
      delete process.env.PLAY_REVIEW_USERNAME;
    } else {
      process.env.PLAY_REVIEW_USERNAME =
        originalReviewUsername;
    }

    if (originalSecret === undefined) {
      delete process.env.AUTH_TOKEN_SECRET;
    } else {
      process.env.AUTH_TOKEN_SECRET = originalSecret;
    }
  });
  it("autoriza o administrador principal", () => {
    const token = createAdminToken("admin-test");

    const req = {
      headers: {
        cookie: `afvr_admin=${encodeURIComponent(token)}`
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    requireMainAdmin(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
  it("bloqueia a conta de revisao da Google Play", () => {
    const token = createAdminToken("googleplayreview");

    const req = {
      headers: {
        cookie: `afvr_admin=${encodeURIComponent(token)}`
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    requireMainAdmin(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      message: "Acesso exclusivo ao administrador principal."
    });
  });
  it("rejeita tokens administrativos invalidos", () => {
    const token = createAdminToken("admin-test");

    const req = {
      headers: {
        cookie: `afvr_admin=${encodeURIComponent(token + "x")}`
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    requireMainAdmin(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Autenticacao administrativa necessaria."
    });
  });
  it("rejeita pedidos sem sessao administrativa", () => {
    const req = {
      headers: {}
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    requireMainAdmin(req, res, next);

    expect(next).not.toHaveBeenCalled();

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      message: "Autenticacao administrativa necessaria."
    });
  });
  it("bloqueia quando ADMIN_USERNAME nao esta configurado", () => {
    const token = createAdminToken("admin-test");

    delete process.env.ADMIN_USERNAME;

    const req = {
      headers: {
        cookie: `afvr_admin=${encodeURIComponent(token)}`
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    requireMainAdmin(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("bloqueia quando AUTH_TOKEN_SECRET nao esta configurado", () => {
    const token = createAdminToken("admin-test");

    delete process.env.AUTH_TOKEN_SECRET;

    const req = {
      headers: {
        cookie: `afvr_admin=${encodeURIComponent(token)}`
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    requireMainAdmin(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("bloqueia tokens com assinatura adulterada", () => {
    const token = createAdminToken("admin-test");
    const parts = token.split(".");

    parts[2] = "assinatura-invalida";

    const req = {
      headers: {
        cookie: `afvr_admin=${encodeURIComponent(parts.join("."))}`
      }
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    requireMainAdmin(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });
});