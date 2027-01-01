import sharp from "sharp";

import {
  preparePlayerPhoto
} from "../../src/services/player-photo.service";

describe("Player Photo Service", () => {

  const validPlayerId = 4534238;

  async function createTestImage(
    format: "jpeg" | "png" | "webp" = "jpeg"
  ): Promise<Buffer> {
    return sharp({
      create: {
        width: 1200,
        height: 900,
        channels: 3,
        background: "#336699"
      }
    })
      .toFormat(format)
      .toBuffer();
  }

  it("rejeita identificadores FPF inválidos", async () => {
    const image = await createTestImage();

    await expect(
      preparePlayerPhoto(0, image)
    ).rejects.toThrow("INVALID_PLAYER_ID");
  });

  it("rejeita imagens vazias", async () => {
    await expect(
      preparePlayerPhoto(validPlayerId, Buffer.alloc(0))
    ).rejects.toThrow("INVALID_PLAYER_PHOTO");
  });

  it("rejeita imagens superiores a 5 MB", async () => {
    const image = Buffer.alloc(
      5 * 1024 * 1024 + 1
    );

    await expect(
      preparePlayerPhoto(validPlayerId, image)
    ).rejects.toThrow("PLAYER_PHOTO_TOO_LARGE");
  });

  it("rejeita formatos não permitidos", async () => {
    const image = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 3,
        background: "#ffffff"
      }
    })
      .gif()
      .toBuffer();

    await expect(
      preparePlayerPhoto(validPlayerId, image)
    ).rejects.toThrow("INVALID_PLAYER_PHOTO_FORMAT");
  });

  it.each(["jpeg", "png", "webp"] as const)(
    "aceita imagens %s e converte para WebP",
    async format => {
      const image = await createTestImage(format);

      const result = await preparePlayerPhoto(
        validPlayerId,
        image
      );

      expect(result.fpfPlayerId).toBe(validPlayerId);
      expect(result.format).toBe("webp");
      expect(result.mimeType).toBe("image/webp");
      expect(result.size).toBeGreaterThan(0);

      const metadata = await sharp(
        result.buffer
      ).metadata();

      expect(metadata.format).toBe("webp");
      expect(metadata.width).toBeLessThanOrEqual(800);
      expect(metadata.height).toBeLessThanOrEqual(800);
    }
  );

});