import express from "express";
import path from "node:path";

import pool from "./config/database";
import authRoutes from "./routes/auth.routes";
import appUserRoutes from "./routes/app-user.routes";
import appUserAdminRoutes from "./routes/app-user-admin.routes";
import playerPhotoAdminRoutes from "./routes/player-photo-admin.routes";
import editorialNewsRoutes from "./routes/editorial-news.routes";
import publicEditorialNewsRoutes from "./routes/public-editorial-news.routes";
import competitionRoutes from "./routes/competition.routes";
import resultRoutes from "./routes/result.routes";
import playerProfileRoutes from "./routes/player-profile.routes";
import standingsRoutes from "./routes/standings.routes";
import statisticsRoutes from "./routes/statistics.routes";
import { getClubNews } from "./controllers/club-news.controller";

import {
  requireStatisticsAccess
} from "./middleware/require-statistics-access";
import {
  requireMainAdmin
} from "./middleware/require-main-admin";

const app = express();

app.set("trust proxy", 1);
app.use(express.json({ limit: "5mb" }));
app.get(
  "/admin-users.html",
  requireMainAdmin,
  (_req, res) => {
    res.sendFile(
      path.join(process.cwd(), "public", "admin-users.html")
    );
  }
);
app.get(
  "/admin-news.html",
  requireMainAdmin,
  (_req, res) => {
    res.sendFile(
      path.join(process.cwd(), "public", "admin-news.html")
    );
  }
);
app.get(
  "/admin.html",
  requireMainAdmin,
  (_req, res) => {
    res.sendFile(
      path.join(process.cwd(), "public", "admin.html")
    );
  }
);
app.get(
  "/admin-player-photos.html",
  requireMainAdmin,
  (_req, res) => {
    res.sendFile(
      path.join(
        process.cwd(),
        "public",
        "admin-player-photos.html"
      )
    );
  }
);
app.get(
  "/statistics.html",
  (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = ((body: unknown) => {
      if (res.statusCode === 401 || res.statusCode === 403) {
        return res.status(res.statusCode).sendFile(
          path.join(
            process.cwd(),
            "public",
            "statistics-access.html"
          )
        );
      }

      return originalJson(body);
    }) as typeof res.json;

    Promise.resolve(
      requireStatisticsAccess(req, res, () => {
        res.sendFile(
          path.join(process.cwd(), "public", "statistics.html")
        );
      })
    ).catch(next);
  }
);
app.use((req, res, next) => {
  let pathname: string;

  try {
    pathname = decodeURIComponent(
      req.path
    );
  } catch {
    res.status(400).json({
      message: "Caminho invalido."
    });
    return;
  }

  const normalizedPath = path.posix.normalize(
    pathname.replace(/\/+/g, "/")
  );

if (
  normalizedPath.toLowerCase() === "/statistics.html" ||
  normalizedPath.toLowerCase() === "/admin-users.html" ||
  normalizedPath.toLowerCase() === "/admin-news.html" ||
  normalizedPath.toLowerCase() === "/admin.html" ||
  normalizedPath.toLowerCase() === "/admin-player-photos.html"
) {
    res.status(403).json({
      message: "Acesso direto nao autorizado."
    });
    return;
  }

  next();
});
app.use(express.static(path.join(process.cwd(), "public")));

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "AFVR Resultados"
  });
});

app.get("/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ready", service: "AFVR Resultados" });
  } catch {
    res.status(503).json({ status: "unavailable", service: "AFVR Resultados" });
  }
});

app.get(["/dashboard", "/competitions", "/results"], (_req, res) => {
  res.sendFile(path.join(process.cwd(), "public", "index.html"));
});

app.get("/team", (_req, res) => {
  res.sendFile(
    path.join(
      process.cwd(),
      "public",
      "team.html"
    )
  );
});
app.get("/news/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(404).send("Notícia não encontrada.");
    return;
  }

  res.sendFile(
    path.join(
      process.cwd(),
      "public",
      "news.html"
    )
  );
});
app.get("/match", (_req, res) => {
  res.sendFile(
    path.join(
      process.cwd(),
      "public",
      "match.html"
    )
  );
});
app.get("/privacy", (_req, res) => {
  res.sendFile(
    path.join(
      process.cwd(),
      "public",
      "privacy.html"
    )
  );
});
app.get("/delete-account", (_req, res) => {
  res.sendFile(
    path.join(
      process.cwd(),
      "public",
      "delete-account.html"
    )
  );
});
app.get("/test-search", (_req, res) => {
  res.json({
    ok: true,
    message: "search route test"
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/auth", appUserRoutes);
app.use("/api/admin/users", appUserAdminRoutes);
app.use("/api/admin/player-photos", playerPhotoAdminRoutes);
app.use("/api/admin/editorial-news", editorialNewsRoutes);
app.use("/api/editorial-news", publicEditorialNewsRoutes);
app.use("/api/competitions", competitionRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/players", playerProfileRoutes);
app.use("/api/standings", standingsRoutes);
app.get("/api/club-news", getClubNews);
app.use("/api/statistics", statisticsRoutes);
export default app;