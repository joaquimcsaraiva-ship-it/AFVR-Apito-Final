import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();

// IPv4: endereços locais, privados e reservados
const blockedIPv4: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4]
];

for (const [address, prefix] of blockedIPv4) {
  blocked.addSubnet(address, prefix, "ipv4");
}

// IPv6: endereços locais, privados e reservados
const blockedIPv6: Array<[string, number]> = [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
  ["2001:db8::", 32]
];

for (const [address, prefix] of blockedIPv6) {
  blocked.addSubnet(address, prefix, "ipv6");
}

export function isBlockedClubAddress(
  address: string
): boolean {
  const family = isIP(address);

  if (family === 0) {
    return true;
  }

  if (family === 4) {
    return blocked.check(address, "ipv4");
  }

  return blocked.check(address, "ipv6");
}

export async function validateClubHostname(
  hostname: string
): Promise<string> {
  const normalized = hostname.trim().toLowerCase();

  if (
    !normalized ||
    normalized === "localhost" ||
    normalized.endsWith(".localhost")
  ) {
    throw new Error("CLUB_NETWORK_HOST_BLOCKED");
  }

  const addresses = isIP(normalized)
    ? [{ address: normalized }]
    : await lookup(normalized, {
        all: true,
        verbatim: true
      });

  if (
    addresses.length === 0 ||
    addresses.some((entry) =>
      isBlockedClubAddress(entry.address)
    )
  ) {
    throw new Error("CLUB_NETWORK_ADDRESS_BLOCKED");
  }

  return addresses[0].address;
}