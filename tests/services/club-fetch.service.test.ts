import axios from "axios";

jest.mock("axios");
const mockValidateClubHostname = jest.fn();

jest.mock(
  "../../src/services/club-network-security.service",
  () => ({
    validateClubHostname: (...args: unknown[]) =>
      mockValidateClubHostname(...args)
  })
);
import {
  fetchWebsiteContent
} from "../../src/services/club-fetch.service";

const mockGet = axios.get as jest.Mock;

describe("club-fetch.service", () => {
beforeEach(() => {
  jest.clearAllMocks();
  mockValidateClubHostname.mockResolvedValue("93.184.216.34");
});

  it("consulta um website HTTPS válido", async () => {
mockGet.mockResolvedValue({
  data: "<html>Notícias do clube</html>",
  headers: {
    "content-type": "text/html"
  }
});

    const result = await fetchWebsiteContent(
      "https://clube.example/noticias"
    );

    expect(result).toContain("Notícias do clube");
    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it("rejeita protocolos perigosos", async () => {
    await expect(
      fetchWebsiteContent("file:///etc/passwd")
    ).rejects.toThrow();

    expect(mockGet).not.toHaveBeenCalled();
  });

  it("rejeita endereços locais", async () => {
    await expect(
      fetchWebsiteContent("http://127.0.0.1:5432")
    ).rejects.toThrow();

    expect(mockGet).not.toHaveBeenCalled();
  });

  it("rejeita localhost", async () => {
    await expect(
      fetchWebsiteContent("http://localhost:3000")
    ).rejects.toThrow();

    expect(mockGet).not.toHaveBeenCalled();
  });

  it("rejeita endereços inválidos", async () => {
    await expect(
      fetchWebsiteContent("endereco-invalido")
    ).rejects.toThrow();

    expect(mockGet).not.toHaveBeenCalled();
  });

  it("desativa redirecionamentos automáticos", async () => {
    mockGet.mockResolvedValue({
  data: "<html>Notícia</html>",
  headers: {
    "content-type": "text/html"
  }
});

    await fetchWebsiteContent(
      "https://clube.example/noticias"
    );

    expect(mockGet).toHaveBeenCalledWith(
      "https://clube.example/noticias",
      expect.objectContaining({
        maxRedirects: 0
      })
    );
  });

  it("mantém um limite de tempo", async () => {
    mockGet.mockResolvedValue({
  data: "<html>Notícia</html>",
  headers: {
    "content-type": "text/html"
  }
});

    await fetchWebsiteContent(
      "https://clube.example/noticias"
    );

    expect(mockGet).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        timeout: 15000
      })
    );
  });
  it("utiliza o IP validado na configuração dos agentes", async () => {
    mockValidateClubHostname.mockResolvedValue("93.184.216.34");

    mockGet.mockResolvedValue({
  data: "<html>Notícia</html>",
  headers: {
    "content-type": "text/html"
  }
});

    await fetchWebsiteContent(
      "https://clube.example/noticias"
    );

    expect(mockValidateClubHostname).toHaveBeenCalledWith(
      "clube.example"
    );

    const config = mockGet.mock.calls[0][1];

    expect(config.proxy).toBe(false);
    expect(config.maxRedirects).toBe(0);
    expect(config.httpAgent).toBeDefined();
    expect(config.httpsAgent).toBeDefined();

    const lookup = config.httpsAgent.options.lookup;

    expect(typeof lookup).toBe("function");

    const callback = jest.fn();

    lookup(
      "clube.example",
      {},
      callback
    );

    expect(callback).toHaveBeenCalledWith(
      null,
      "93.184.216.34",
      4
    );

    expect(
      config.httpsAgent.options.rejectUnauthorized
    ).toBe(true);
  });
  it("rejeita respostas JSON", async () => {
    mockGet.mockResolvedValue({
      data: '{"message":"teste"}',
      headers: {
        "content-type": "application/json"
      }
    });

    await expect(
      fetchWebsiteContent("https://clube.example/noticias")
    ).rejects.toThrow("CLUB_FETCH_INVALID_CONTENT_TYPE");
  });
  it("limita o tamanho das respostas a 2 MB", async () => {
    mockGet.mockResolvedValue({
      data: "<html>Notícia de teste</html>",
      headers: {
        "content-type": "text/html"
      }
    });

    await fetchWebsiteContent(
      "https://clube.example/noticias"
    );

    const config = mockGet.mock.calls[0][1];

    expect(config.maxContentLength).toBe(2 * 1024 * 1024);
    expect(config.maxBodyLength).toBe(2 * 1024 * 1024);
  });
});