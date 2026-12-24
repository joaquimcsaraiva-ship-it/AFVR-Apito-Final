import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  userLoginRateLimit
} from "../../src/middleware/user-login-rate-limit";

describe("userLoginRateLimit", () => {
  const next = jest.fn() as NextFunction;

  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("permite oito pedidos dentro do limite", () => {
    const req = {
      ip: "192.0.2.201"
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    for (let i = 0; i < 8; i++) {
      userLoginRateLimit(req, res, next);
    }

    expect(next).toHaveBeenCalledTimes(8);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
  it("bloqueia o nono pedido do mesmo IP", () => {
    const req = {
      ip: "192.0.2.202"
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    for (let i = 0; i < 9; i++) {
      userLoginRateLimit(req, res, next);
    }

    expect(next).toHaveBeenCalledTimes(8);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      message:
        "Demasiadas tentativas de login. Aguarde 15 minutos."
    });
  });
  it("repoe o limite apos 15 minutos", () => {
    jest.useFakeTimers();

    try {
      jest.setSystemTime(
        new Date("2026-01-01T12:00:00Z")
      );

      const req = {
        ip: "192.0.2.203"
      } as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      for (let i = 0; i < 9; i++) {
        userLoginRateLimit(req, res, next);
      }

      expect(next).toHaveBeenCalledTimes(8);
      expect(res.status).toHaveBeenCalledWith(429);

      jest.advanceTimersByTime(15 * 60 * 1000);

      userLoginRateLimit(req, res, next);

      expect(next).toHaveBeenCalledTimes(9);
      expect(res.status).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });
});