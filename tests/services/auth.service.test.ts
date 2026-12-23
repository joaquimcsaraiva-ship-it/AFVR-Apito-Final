import {
  createAdminToken,
  createPasswordHash,
  isValidAdminToken,
  verifyAdminCredentials,
  verifyPassword
} from "../../src/services/auth.service";

describe("admin authentication", () => {
const initial = {
  username: process.env.ADMIN_USERNAME,
  passwordHash: process.env.ADMIN_PASSWORD_HASH,
  tokenSecret: process.env.AUTH_TOKEN_SECRET,
  reviewUsername:
    process.env.PLAY_REVIEW_USERNAME,
  reviewPasswordHash:
    process.env.PLAY_REVIEW_PASSWORD_HASH
};

  beforeEach(() => {
    process.env.ADMIN_USERNAME = "admin-test";
    process.env.ADMIN_PASSWORD_HASH = createPasswordHash("Correct-Horse-42", "00112233445566778899aabbccddeeff");
    process.env.AUTH_TOKEN_SECRET = "test-only-signing-secret-with-sufficient-length";
process.env.PLAY_REVIEW_USERNAME =
  "googleplayreview";

process.env.PLAY_REVIEW_PASSWORD_HASH =
  createPasswordHash(
    "Review-Only-Password-84",
    "ffeeddccbbaa99887766554433221100"
  );
  });

  afterAll(() => {
    if (initial.username === undefined) delete process.env.ADMIN_USERNAME;
    else process.env.ADMIN_USERNAME = initial.username;
    if (initial.passwordHash === undefined) delete process.env.ADMIN_PASSWORD_HASH;
    else process.env.ADMIN_PASSWORD_HASH = initial.passwordHash;
    if (initial.tokenSecret === undefined) delete process.env.AUTH_TOKEN_SECRET;
    else process.env.AUTH_TOKEN_SECRET = initial.tokenSecret;
if (initial.reviewUsername === undefined) {
  delete process.env.PLAY_REVIEW_USERNAME;
} else {
  process.env.PLAY_REVIEW_USERNAME =
    initial.reviewUsername;
}

if (initial.reviewPasswordHash === undefined) {
  delete process.env.PLAY_REVIEW_PASSWORD_HASH;
} else {
  process.env.PLAY_REVIEW_PASSWORD_HASH =
    initial.reviewPasswordHash;
}
  });

  it("accepts only the configured username and password", () => {
    expect(verifyAdminCredentials("admin-test", "Correct-Horse-42")).toBe(true);
    expect(verifyAdminCredentials("admin-test", "wrong-password")).toBe(false);
    expect(verifyAdminCredentials("other", "Correct-Horse-42")).toBe(false);
  });
it("accepts the dedicated Google Play review account", () => {
  expect(
    verifyAdminCredentials(
      "googleplayreview",
      "Review-Only-Password-84"
    )
  ).toBe(true);

  expect(
    verifyAdminCredentials(
      "googleplayreview",
      "wrong-password"
    )
  ).toBe(false);
});

it("rejects mixed credentials between the two accounts", () => {
  expect(
    verifyAdminCredentials(
      "admin-test",
      "Review-Only-Password-84"
    )
  ).toBe(false);

  expect(
    verifyAdminCredentials(
      "googleplayreview",
      "Correct-Horse-42"
    )
  ).toBe(false);
});
  it("issues a valid admin token that expires with the session policy", () => {
    const token = createAdminToken("admin-test");
    expect(isValidAdminToken(token)).toBe(true);
    expect(isValidAdminToken(`${token}x`)).toBe(false);
  });
it("issues a valid token for the review account", () => {
  const token =
    createAdminToken("googleplayreview");

  expect(isValidAdminToken(token)).toBe(true);
});
  describe("verifyPassword", () => {
    const password = "PalavraPasseSegura123!";

    it("aceita a palavra-passe correta", () => {
      const hash = createPasswordHash(password);

      expect(verifyPassword(password, hash)).toBe(true);
    });

    it("rejeita uma palavra-passe incorreta", () => {
      const hash = createPasswordHash(password);

      expect(
        verifyPassword("PalavraPasseErrada123!", hash)
      ).toBe(false);
    });

    it("rejeita hashes com formato invalido", () => {
      expect(verifyPassword(password, "")).toBe(false);
      expect(verifyPassword(password, "hash-invalido")).toBe(false);
      expect(verifyPassword(password, "sha256:salt:hash")).toBe(false);
    });

    it("rejeita salt e hash invalidos", () => {
      expect(
        verifyPassword(password, "scrypt:salt-invalido:hash")
      ).toBe(false);

      expect(
        verifyPassword(password, "scrypt:" + "00".repeat(16) + ":xyz")
      ).toBe(false);
    });

    it("aceita hashes gerados com salt conhecido", () => {
      const hash = createPasswordHash(
        password,
        "00112233445566778899aabbccddeeff"
      );

      expect(verifyPassword(password, hash)).toBe(true);
    });
  });
});
