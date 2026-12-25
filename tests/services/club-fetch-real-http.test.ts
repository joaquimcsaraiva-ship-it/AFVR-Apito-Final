import http from "node:http";
import type { AddressInfo } from "node:net";
import axios from "axios";

import {
  fetchWebsiteContent
} from "../../src/services/club-fetch.service";

describe("club-fetch HTTP real", () => {
  it("testa Axios local e confirma o bloqueio do serviço", async () => {
    const server = http.createServer((_req, res) => {
      res.writeHead(200, {
        "Content-Type": "text/html"
      });
      res.end("<html>Teste HTTP local</html>");
    });

    try {
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });

      const address = server.address() as AddressInfo;
      const url = `http://127.0.0.1:${address.port}/`;

      const response = await axios.get(url, {
        proxy: false,
        timeout: 5000
      });

      expect(response.status).toBe(200);
      expect(response.data).toContain("Teste HTTP local");

      await expect(
        fetchWebsiteContent(url)
      ).rejects.toThrow("CLUB_FETCH_PRIVATE_HOST");

    } finally {
      if (server.listening) {
        await new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }
    }
  });
});