import express from "express";
import request from "supertest";

const mockGetPlayerProfileByFpfId = jest.fn();
const mockListPlayerMatchAppearances = jest.fn();

jest.mock(
  "../src/repositories/player-profile.repository",
  () => ({
    getPlayerProfileByFpfId: (
      id: number
    ) => mockGetPlayerProfileByFpfId(id),

    listPlayerMatchAppearances: (
      id: number
    ) => mockListPlayerMatchAppearances(id)
  })
);

import playerProfileRoutes from "../src/routes/player-profile.routes";

describe("player-profile.routes", () => {
  const app = express();

  app.use(express.json());
  app.use("/api/players", playerProfileRoutes);

  beforeEach(() => {
    jest.resetAllMocks();
mockListPlayerMatchAppearances.mockResolvedValue([]);
  });

  it("rejeita identificador zero", async () => {
    const response = await request(app)
      .get("/api/players/0");

    expect(response.status).toBe(400);
    expect(mockGetPlayerProfileByFpfId)
      .not.toHaveBeenCalled();
  });

  it("rejeita identificador nao numerico", async () => {
    const response = await request(app)
      .get("/api/players/abc");

    expect(response.status).toBe(400);
    expect(mockGetPlayerProfileByFpfId)
      .not.toHaveBeenCalled();
  });

  it("devolve 404 para perfil inexistente", async () => {
    mockGetPlayerProfileByFpfId.mockResolvedValue(null);

    const response = await request(app)
      .get("/api/players/999999999");

    expect(response.status).toBe(404);
  });

  it("devolve perfil valido", async () => {
    const profile = {
      id: 55,
      fpfPlayerId: 4534238,
      displayName: "Daniel Pereira",
      photoUrl: null
    };

    mockGetPlayerProfileByFpfId.mockResolvedValue(profile);

    const response = await request(app)
      .get("/api/players/4534238");

    expect(response.status).toBe(200);
expect(response.body).toEqual({
  ...profile,
  stats: {
    appearances: 0,
    starts: 0,
    substitutions: 0
  },
  competitions: [],
  appearances: []
});
  });

  it("devolve 503 quando o repositorio falha", async () => {
    mockGetPlayerProfileByFpfId.mockRejectedValue(
      new Error("Erro simulado")
    );

    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      const response = await request(app)
        .get("/api/players/4534238");

      expect(response.status).toBe(503);
    } finally {
      consoleSpy.mockRestore();
    }
  });
});