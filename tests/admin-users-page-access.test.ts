import request from "supertest";

import {
  createAdminToken
} from "../src/services/auth.service";

import app from "../src/app";

describe("admin users page access", () => {
  const originalAdminUsername =
    process.env.ADMIN_USERNAME;

  const originalReviewUsername =
    process.env.PLAY_REVIEW_USERNAME;

  const originalSecret =
    process.env.AUTH_TOKEN_SECRET;

  beforeEach(() => {
    process.env.ADMIN_USERNAME = "admin-test";

    process.env.PLAY_REVIEW_USERNAME =
      "googleplayreview";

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
  it("bloqueia visitantes na pagina administrativa", async () => {
    const response = await request(app)
      .get("/admin-users.html");

    expect(response.status).toBe(401);

    expect(response.body).toEqual({
      message: "Autenticacao administrativa necessaria."
    });

    expect(response.text).not.toContain(
      "Administração de Utilizadores"
    );
  });
  it("bloqueia a conta de revisao na pagina administrativa", async () => {
    const token = createAdminToken("googleplayreview");

    const response = await request(app)
      .get("/admin-users.html")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(403);

    expect(response.body).toEqual({
      message: "Acesso exclusivo ao administrador principal."
    });

    expect(response.text).not.toContain(
      "Administração de Utilizadores"
    );
  });
  it("permite acesso ao administrador principal", async () => {
    const token = createAdminToken("admin-test");

    const response = await request(app)
      .get("/admin-users.html")
      .set(
        "Cookie",
        `afvr_admin=${encodeURIComponent(token)}`
      );

    expect(response.status).toBe(200);

    expect(response.headers["content-type"]).toContain(
      "text/html"
    );

    expect(response.text).toContain(
      "Administração de Utilizadores"
    );
  });
  it.each([
    "/admin-users",
    "//admin-users.html",
    "/./admin-users.html"
  ])("bloqueia acesso alternativo por %s", async (url) => {
    const response = await request(app).get(url);

    expect(response.status).not.toBe(200);

    expect(response.text).not.toContain(
      "Administração de Utilizadores"
    );
  });
});
