import https from "node:https";
import type { AddressInfo } from "node:net";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

describe("club-fetch HTTPS hostname security", () => {
  it("rejeita certificado de outro dominio", async () => {
    const certDir = await mkdtemp(
      path.join(tmpdir(), "afvr-hostname-test-")
    );

    let server: ReturnType<typeof https.createServer> | undefined;

    try {
      const keyPath = path.join(certDir, "server.key");
      const certPath = path.join(certDir, "server.crt");

      const openssl = process.env.OPENSSL_BIN || "openssl";

      execFileSync(openssl, [
        "req",
        "-x509",
        "-newkey", "rsa:2048",
        "-sha256",
        "-nodes",
        "-keyout", keyPath,
        "-out", certPath,
        "-days", "1",
        "-subj", "/CN=clube-teste.invalid",
        "-addext", "subjectAltName=DNS:clube-teste.invalid"
      ], {
        stdio: "ignore"
      });

      const key = await readFile(keyPath);
      const cert = await readFile(certPath);

      server = https.createServer({
        key,
        cert
      }, (_req, res) => {
        res.writeHead(200, {
          "Content-Type": "text/html"
        });
        res.end("<html>Teste HTTPS</html>");
      });

      await new Promise<void>((resolve, reject) => {
        server!.once("error", reject);
        server!.listen(0, "127.0.0.1", resolve);
      });

      const address = server.address() as AddressInfo;

      await expect(
        new Promise<void>((resolve, reject) => {
          https.get(
            {
              hostname: "localhost",
              port: address.port,
              family: 4,
              ca: cert,
              rejectUnauthorized: true,
              servername: "localhost"
            },
            (response) => {
              response.resume();
              resolve();
            }
          ).on("error", reject);
        })
      ).rejects.toMatchObject({
        code: "ERR_TLS_CERT_ALTNAME_INVALID"
      });

    } finally {
      try {
        if (server?.listening) {
          await new Promise<void>((resolve, reject) => {
            server!.close((error) => {
              if (error) reject(error);
              else resolve();
            });
          });
        }
      } finally {
        server?.closeAllConnections();
        await rm(certDir, {
          recursive: true,
          force: true
        });
      }
    }
  });
});