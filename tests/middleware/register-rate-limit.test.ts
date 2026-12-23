import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  registerRateLimit
} from "../../src/middleware/register-rate-limit";

describe("registerRateLimit", () => {
  const next = jest.fn() as NextFunction;

  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("permite cinco pedidos dentro do limite", () => {
    const req = {
      ip: "192.0.2.103"
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    for (let i = 0; i < 5; i++) {
      registerRateLimit(req, res, next);
    }

    expect(next).toHaveBeenCalledTimes(5);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
  it("bloqueia o sexto pedido do mesmo IP", () => {
    const req = {
      ip: "192.0.2.104"
    } as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    for (let i = 0; i < 6; i++) {
      registerRateLimit(req, res, next);
    }

    expect(next).toHaveBeenCalledTimes(5);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      message:
        "Demasiados pedidos de registo. Aguarde 15 minutos."
    });
  });
  it("repõe o limite após 15 minutos", () => {
    jest.useFakeTimers();

    try {
      jest.setSystemTime(
        new Date("2026-01-01T12:00:00Z")
      );

      const req = {
        ip: "192.0.2.105"
      } as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      for (let i = 0; i < 6; i++) {
        registerRateLimit(req, res, next);
      }

      expect(next).toHaveBeenCalledTimes(5);
      expect(res.status).toHaveBeenCalledWith(429);

      jest.advanceTimersByTime(15 * 60 * 1000);

      registerRateLimit(req, res, next);

      expect(next).toHaveBeenCalledTimes(6);
      expect(res.status).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });
});