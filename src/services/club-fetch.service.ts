import axios from "axios";
import {
  validateClubHostname
} from "./club-network-security.service";

import { Agent as HttpAgent } from "node:http";
import { Agent as HttpsAgent } from "node:https";

export async function fetchWebsiteContent(
  url: string
): Promise<string> {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new Error("CLUB_FETCH_INVALID_URL");
  }

  if (
    parsed.protocol !== "http:" &&
    parsed.protocol !== "https:"
  ) {
    throw new Error("CLUB_FETCH_INVALID_PROTOCOL");
  }

  const hostname = parsed.hostname.toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  ) {
    throw new Error("CLUB_FETCH_PRIVATE_HOST");
  }
  const validatedIp =
    await validateClubHostname(hostname);

  const safeLookup = (
    _hostname: string,
    options: { all?: boolean },
    callback: (
      error: Error | null,
      address: any,
      family?: number
    ) => void
  ) => {
    const family = validatedIp.includes(":") ? 6 : 4;

    if (options.all) {
      callback(null, [
        {
          address: validatedIp,
          family
        }
      ]);
      return;
    }

    callback(null, validatedIp, family);
  };
  const httpAgent = new HttpAgent({
    lookup: safeLookup
  });

  const httpsAgent = new HttpsAgent({
    lookup: safeLookup,
    rejectUnauthorized: true
  });
  const response = await axios.get(url, {
    timeout: 15000,
maxContentLength: 2 * 1024 * 1024,
maxBodyLength: 2 * 1024 * 1024,
    maxRedirects: 0,
    proxy: false,
    httpAgent,
    httpsAgent,
    headers: {
      "User-Agent": "AFVRResultadosBot/1.0"
    }
  });
  const contentType = String(
    response.headers?.["content-type"] ?? ""
  ).toLowerCase();

  if (!contentType.includes("text/html")) {
    throw new Error("CLUB_FETCH_INVALID_CONTENT_TYPE");
  }

  if (typeof response.data !== "string") {
    throw new Error("CLUB_FETCH_INVALID_CONTENT");
  }

  return response.data;
}