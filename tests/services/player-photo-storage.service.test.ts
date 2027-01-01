import { PassThrough } from "stream";
import sharp from "sharp";

import { v2 as cloudinary } from "cloudinary";

import {
  uploadProtectedPlayerPhoto
} from "../../src/services/player-photo-storage.service";

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn()
    }
  }
}));

const mockUploadStream =
  cloudinary.uploader.upload_stream as jest.Mock;

describe("Player Photo Storage Service", () => {

  const playerId = 4534238;

  const originalEnv = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();

    process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
    process.env.CLOUDINARY_API_KEY = "test-key";
    process.env.CLOUDINARY_API_SECRET = "test-secret";
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  async function createTestImage(): Promise<Buffer> {
    return sharp({
      create: {
        width: 200,
        height: 200,
        channels: 3,
        background: "#336699"
      }
    })
      .jpeg()
      .toBuffer();
  }

  it("rejeita armazenamento sem permissão", async () => {
    const image = await createTestImage();

    await expect(
      uploadProtectedPlayerPhoto(playerId, image, false)
    ).rejects.toThrow(
      "PLAYER_PHOTO_PERMISSION_REQUIRED"
    );

    expect(mockUploadStream).not.toHaveBeenCalled();
  });

  it("rejeita configuração Cloudinary incompleta", async () => {
    delete process.env.CLOUDINARY_API_SECRET;

    const image = await createTestImage();

    await expect(
      uploadProtectedPlayerPhoto(playerId, image, true)
    ).rejects.toThrow(
      "CLOUDINARY_NOT_CONFIGURED"
    );

    expect(mockUploadStream).not.toHaveBeenCalled();
  });

  it("utiliza armazenamento autenticado", async () => {
    mockUploadStream.mockImplementation(
      (options, callback) => {
        const stream = new PassThrough();

        stream.on("finish", () => {
          callback(null, {
            asset_id: "test-asset-id",
            public_id: "test-player-photo",
            type: "authenticated"
          });
        });

        return stream;
      }
    );

    const image = await createTestImage();

    const result = await uploadProtectedPlayerPhoto(
      playerId,
      image,
      true
    );

    expect(mockUploadStream).toHaveBeenCalledWith(
      expect.objectContaining({
        folder: "afvr-apito-final/players/pending",
        resource_type: "image",
        type: "authenticated",
        format: "webp",
        overwrite: false
      }),
      expect.any(Function)
    );

    expect(result).toEqual({
      fpfPlayerId: playerId,
      assetId: "test-asset-id",
      publicId: "test-player-photo",
      format: "webp",
      deliveryType: "authenticated"
    });
  });

  it("rejeita falhas no armazenamento", async () => {
    mockUploadStream.mockImplementation(
      (_options, callback) => {
        const stream = new PassThrough();

        stream.on("finish", () => {
          callback(new Error("Simulated failure"), null);
        });

        return stream;
      }
    );

    const image = await createTestImage();

    await expect(
      uploadProtectedPlayerPhoto(playerId, image, true)
    ).rejects.toThrow(
      "PLAYER_PHOTO_STORAGE_FAILED"
    );
  });

});