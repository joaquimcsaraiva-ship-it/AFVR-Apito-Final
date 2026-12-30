import sharp from "sharp";

const mockUploadStream = jest.fn();

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: (...args: unknown[]) =>
        mockUploadStream(...args)
    }
  }
}));

import {
  uploadEditorialImage
} from "../../src/services/editorial-image.service";

describe("editorial-image.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejeita imagens vazias", async () => {
    await expect(
      uploadEditorialImage(Buffer.alloc(0))
    ).rejects.toThrow("Imagem obrigatória.");

    expect(mockUploadStream).not.toHaveBeenCalled();
  });

  it("rejeita imagens superiores a 5 MB", async () => {
    await expect(
      uploadEditorialImage(
        Buffer.alloc(5 * 1024 * 1024 + 1)
      )
    ).rejects.toThrow(
      "A imagem não pode exceder 5 MB."
    );

    expect(mockUploadStream).not.toHaveBeenCalled();
  });

  it("rejeita formatos inválidos", async () => {
    await expect(
      uploadEditorialImage(
        Buffer.from("ficheiro inválido")
      )
    ).rejects.toThrow();

    expect(mockUploadStream).not.toHaveBeenCalled();
  });

  it("converte imagens válidas para WebP", async () => {
    const image = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 3,
        background: "#ffffff"
      }
    })
      .png()
      .toBuffer();

    mockUploadStream.mockImplementation(
      (_options, callback) => ({
        end: (_buffer: Buffer) => {
          callback(null, {
            secure_url:
              "https://res.cloudinary.com/teste/image/upload/v1/afvr-apito-final/editorial/teste.webp"
          });
        }
      })
    );

    const result = await uploadEditorialImage(image);

    expect(result).toContain("https://res.cloudinary.com/");
    expect(mockUploadStream).toHaveBeenCalled();
  });

  it("trata falhas do Cloudinary", async () => {
    const image = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 3,
        background: "#ffffff"
      }
    })
      .png()
      .toBuffer();

    mockUploadStream.mockImplementation(
      (_options, callback) => ({
        end: () => {
          callback(new Error("Erro simulado"), null);
        }
      })
    );

    await expect(
      uploadEditorialImage(image)
    ).rejects.toThrow(
      "Não foi possível carregar a fotografia."
    );
  });
});