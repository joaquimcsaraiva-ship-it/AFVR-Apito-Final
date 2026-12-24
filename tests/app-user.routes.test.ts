import express from "express";
import request from "supertest";

const mockRegister = jest.fn();
const mockLogin = jest.fn();
jest.mock("../src/controllers/app-user.controller", () => ({
  register: (req: unknown, res: unknown) =>
    mockRegister(req, res),

  login: (req: unknown, res: unknown) =>
    mockLogin(req, res)
}));

import appUserRoutes from "../src/routes/app-user.routes";

describe("app-user.routes", () => {
  const app = express();

  app.use(express.json());
  app.use("/api/users", appUserRoutes);

  beforeEach(() => {
    jest.clearAllMocks();

    mockRegister.mockImplementation((_req, res) => {
      res.status(201).json({
        message: "Registo recebido.",
        user: {
          id: 1,
          status: "pending"
        }
      });
    });
  });
  it("POST /api/users/register devolve 201", async () => {
    const response = await request(app)
      .post("/api/users/register")
      .send({
        name: "Utilizador Teste",
        email: "teste@exemplo.invalid",
        password: "PalavraPasseSegura123!"
      });

    expect(response.status).toBe(201);

    expect(response.body).toEqual({
      message: "Registo recebido.",
      user: {
        id: 1,
        status: "pending"
      }
    });

    expect(mockRegister).toHaveBeenCalledTimes(1);

    expect(response.body).not.toHaveProperty("password");
    expect(response.body).not.toHaveProperty("passwordHash");
  });
  it("GET /api/users/register devolve 404", async () => {
    const response = await request(app)
      .get("/api/users/register");

    expect(response.status).toBe(404);

    expect(mockRegister).not.toHaveBeenCalled();
  });
});