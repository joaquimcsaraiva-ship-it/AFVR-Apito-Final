import express from "express";
import request from "supertest";

const mockRequireMainAdmin = jest.fn();
const mockSearchPlayerProfiles = jest.fn();

jest.mock("../src/middleware/require-main-admin", () => ({
  requireMainAdmin: (req: any, res: any, next: any) =>
    mockRequireMainAdmin(req, res, next)
}));

jest.mock("../src/repositories/player-profile.repository", () => ({
  searchPlayerProfiles: (term: string) =>
    mockSearchPlayerProfiles(term)
}));

import playerPhotoAdminRoutes from
  "../src/routes/player-photo-admin.routes";

describe("player-photo-admin.routes", () => {
  const app = express();

  app.use(express.json());
  app.use("/api/admin/player-photos", playerPhotoAdminRoutes);

  beforeEach(() => {
    jest.resetAllMocks();

    mockRequireMainAdmin.mockImplementation(
      (_req, _res, next) => next()
    );

    mockSearchPlayerProfiles.mockResolvedValue([]);
  });

  it("bloqueia utilizadores nao autenticados", async () => {
    mockRequireMainAdmin.mockImplementation((_req, res) => {
      res.status(401).json({
        message: "Não autenticado."
      });
    });

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(401);
    expect(mockSearchPlayerProfiles).not.toHaveBeenCalled();
  });

  it("bloqueia utilizadores sem permissoes", async () => {
    mockRequireMainAdmin.mockImplementation((_req, res) => {
      res.status(403).json({
        message: "Acesso negado."
      });
    });

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(403);
    expect(mockSearchPlayerProfiles).not.toHaveBeenCalled();
  });

  it("permite pesquisa ao administrador principal", async () => {
    const players = [{
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira"
    }];

    mockSearchPlayerProfiles.mockResolvedValue(players);

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      players,
      total: 1
    });

    expect(mockSearchPlayerProfiles)
      .toHaveBeenCalledWith("Daniel");
  });

  it("rejeita pesquisas invalidas", async () => {
    const response = await request(app)
      .get("/api/admin/player-photos/search");

    expect(response.status).toBe(400);
    expect(mockSearchPlayerProfiles).not.toHaveBeenCalled();
  });

  it("nao devolve dados fotograficos", async () => {
    mockSearchPlayerProfiles.mockResolvedValue([{
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira"
    }]);

    const response = await request(app)
      .get("/api/admin/player-photos/search?q=Daniel");

    expect(response.status).toBe(200);

    const player = response.body.players[0];

    expect(player).not.toHaveProperty("photoUrl");
    expect(player).not.toHaveProperty("photoAuthorized");
    expect(player).not.toHaveProperty("photoSource");
  });
});