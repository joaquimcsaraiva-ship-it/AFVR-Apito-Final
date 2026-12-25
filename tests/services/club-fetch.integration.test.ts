import axios from "axios";
import {
  fetchWebsiteContent
} from "../../src/services/club-fetch.service";

jest.mock("axios");

const mockGet = axios.get as jest.Mock;

describe("club-fetch.integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("bloqueia um servidor HTTP local", async () => {
    await expect(
      fetchWebsiteContent("http://127.0.0.1:3000")
    ).rejects.toThrow();

    expect(mockGet).not.toHaveBeenCalled();
  });

  it("bloqueia um servidor HTTPS local", async () => {
    await expect(
      fetchWebsiteContent("https://localhost:3443")
    ).rejects.toThrow();

    expect(mockGet).not.toHaveBeenCalled();
  });

  it("rejeita protocolos nao autorizados", async () => {
    await expect(
      fetchWebsiteContent("file:///etc/passwd")
    ).rejects.toThrow();

    expect(mockGet).not.toHaveBeenCalled();
  });
});