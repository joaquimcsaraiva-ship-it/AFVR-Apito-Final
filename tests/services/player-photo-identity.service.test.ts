import { createHash } from "crypto";

import {
  identifyPlayerPhoto
} from "../../src/services/player-photo-identity.service";

describe("Player Photo Identity Service", () => {

  const playerId = 4534238;

  it("gera um hash SHA-256 válido", () => {
    const buffer = Buffer.from("test-photo");

    const result = identifyPlayerPhoto(
      playerId,
      buffer
    );

    const expectedHash = createHash("sha256")
      .update(buffer)
      .digest("hex");

    expect(result).toEqual({
      fpfPlayerId: playerId,
      sha256: expectedHash,
      size: buffer.length
    });

    expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it("gera o mesmo hash para ficheiros iguais", () => {
    const buffer = Buffer.from("same-photo");

    const first = identifyPlayerPhoto(
      playerId,
      buffer
    );

    const second = identifyPlayerPhoto(
      playerId,
      Buffer.from(buffer)
    );

    expect(first.sha256).toBe(second.sha256);
  });

  it("gera hashes diferentes para ficheiros diferentes", () => {
    const first = identifyPlayerPhoto(
      playerId,
      Buffer.from("photo-one")
    );

    const second = identifyPlayerPhoto(
      playerId,
      Buffer.from("photo-two")
    );

    expect(first.sha256).not.toBe(second.sha256);
  });

  it("rejeita identificadores FPF inválidos", () => {
    expect(() =>
      identifyPlayerPhoto(
        0,
        Buffer.from("photo")
      )
    ).toThrow("INVALID_PLAYER_ID");
  });

  it("rejeita ficheiros vazios", () => {
    expect(() =>
      identifyPlayerPhoto(
        playerId,
        Buffer.alloc(0)
      )
    ).toThrow("INVALID_PLAYER_PHOTO");
  });

  it("rejeita ficheiros superiores a 5 MB", () => {
    const buffer = Buffer.alloc(
      5 * 1024 * 1024 + 1
    );

    expect(() =>
      identifyPlayerPhoto(
        playerId,
        buffer
      )
    ).toThrow("PLAYER_PHOTO_TOO_LARGE");
  });

});