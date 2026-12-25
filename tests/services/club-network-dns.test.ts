const mockLookup = jest.fn();

jest.mock("node:dns/promises", () => ({
  lookup: (...args: unknown[]) => mockLookup(...args)
}));

import {
  validateClubHostname
} from "../../src/services/club-network-security.service";

describe("club-network-security DNS", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("permite um dominio com IP publico", async () => {
    mockLookup.mockResolvedValue([
      { address: "8.8.8.8", family: 4 }
    ]);

    await expect(
      validateClubHostname("clube.example")
    ).resolves.toBe("8.8.8.8");

    expect(mockLookup).toHaveBeenCalledWith(
      "clube.example",
      expect.objectContaining({ all: true })
    );
  });

  it("bloqueia dominio com IP privado", async () => {
    mockLookup.mockResolvedValue([
      { address: "192.168.1.10", family: 4 }
    ]);

    await expect(
      validateClubHostname("clube.example")
    ).rejects.toThrow("CLUB_NETWORK_ADDRESS_BLOCKED");
  });

  it("bloqueia respostas DNS com IP publico e privado", async () => {
    mockLookup.mockResolvedValue([
      { address: "8.8.8.8", family: 4 },
      { address: "127.0.0.1", family: 4 }
    ]);

    await expect(
      validateClubHostname("clube.example")
    ).rejects.toThrow("CLUB_NETWORK_ADDRESS_BLOCKED");
  });

  it("bloqueia respostas DNS vazias", async () => {
    mockLookup.mockResolvedValue([]);

    await expect(
      validateClubHostname("clube.example")
    ).rejects.toThrow("CLUB_NETWORK_ADDRESS_BLOCKED");
  });

  it("propaga falhas de resolucao DNS", async () => {
    mockLookup.mockRejectedValue(
      new Error("DNS_UNAVAILABLE")
    );

    await expect(
      validateClubHostname("clube.example")
    ).rejects.toThrow("DNS_UNAVAILABLE");
  });

  it("bloqueia dominio com IPv6 privado", async () => {
    mockLookup.mockResolvedValue([
      { address: "fc00::1", family: 6 }
    ]);

    await expect(
      validateClubHostname("clube.example")
    ).rejects.toThrow("CLUB_NETWORK_ADDRESS_BLOCKED");
  });
});