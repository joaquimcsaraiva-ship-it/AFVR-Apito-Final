import type {
  Request,
  Response,
  NextFunction
} from "express";

const attempts = new Map<
  string,
  { count: number; startedAt: number }
>();

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;
export function userLoginRateLimit(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const address = req.ip ?? "unknown";
  const now = Date.now();
  const current = attempts.get(address);

  if (
    current &&
    now - current.startedAt < WINDOW_MS
  ) {
    if (current.count >= MAX_ATTEMPTS) {
      res.status(429).json({
        message:
          "Demasiadas tentativas de login. Aguarde 15 minutos."
      });
      return;
    }

    current.count += 1;
  } else {
    attempts.set(address, {
      count: 1,
      startedAt: now
    });
  }

  next();
}