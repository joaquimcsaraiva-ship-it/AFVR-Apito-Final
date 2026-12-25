import {
  isBlockedClubAddress,
  validateClubHostname
} from "../../src/services/club-network-security.service";

describe("club-network-security.service", () => {

  describe("isBlockedClubAddress", () => {

    it.each([
      "127.0.0.1",
      "10.0.0.1",
      "172.16.0.1",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "224.0.0.1",
      "255.255.255.255"
    ])("bloqueia IPv4 reservado %s", (address) => {
      expect(isBlockedClubAddress(address)).toBe(true);
    });

    it.each([
      "::1",
      "fc00::1",
      "fe80::1",
      "ff02::1",
      "2001:db8::1",
"::ffff:127.0.0.1",
"::ffff:192.168.1.1"
    ])("bloqueia IPv6 reservado %s", (address) => {
      expect(isBlockedClubAddress(address)).toBe(true);
    });

it.each([
  "8.8.8.8",
  "1.1.1.1",
  "9.9.9.9",
  "::ffff:8.8.8.8"
])("permite endereco publico %s", (address) => {
      expect(isBlockedClubAddress(address)).toBe(false);
    });

    it("rejeita enderecos invalidos", () => {
      expect(isBlockedClubAddress("nao-e-ip")).toBe(true);
    });
  });

  describe("validateClubHostname", () => {

    it("bloqueia localhost", async () => {
      await expect(
        validateClubHostname("localhost")
      ).rejects.toThrow("CLUB_NETWORK_HOST_BLOCKED");
    });

    it("bloqueia enderecos privados diretos", async () => {
      await expect(
        validateClubHostname("192.168.1.10")
      ).rejects.toThrow("CLUB_NETWORK_ADDRESS_BLOCKED");
    });

    it("permite um endereco publico direto", async () => {
      await expect(
        validateClubHostname("8.8.8.8")
      ).resolves.toBe("8.8.8.8");
    });
  });

});