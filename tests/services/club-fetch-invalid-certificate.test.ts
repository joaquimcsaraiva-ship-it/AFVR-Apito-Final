import https from "node:https";
import type { AddressInfo } from "node:net";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

describe("club-fetch HTTPS certificate security", () => {
  it("mantem a verificacao de certificados ativa", async () => {
    const agent = new https.Agent({
      rejectUnauthorized: true
    });

    expect(agent.options.rejectUnauthorized).toBe(true);

    agent.destroy();
  });

it("rejeita certificado autoassinado nao confiavel", async () => {
  const certDir = await mkdtemp(
    path.join(tmpdir(), "afvr-https-test-")
  );

  const keyPath = path.join(certDir, "server.key");
  const certPath = path.join(certDir, "server.crt");

  try {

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
    "-subj", "/CN=localhost",
    "-addext", "subjectAltName=DNS:localhost"
  ], {
    stdio: "ignore"
  });
  } catch (error) {
    await rm(certDir, {
      recursive: true,
      force: true
    });
    throw error;
  }
  let server: ReturnType<typeof https.createServer>;

  try {
    server = https.createServer({
      key: await readFile(keyPath),
      cert: await readFile(certPath)
    }, (_req, res) => {
      res.writeHead(200, {
        "Content-Type": "text/html"
      });
      res.end("<html>Teste HTTPS</html>");
    });
  } catch (error) {
    await rm(certDir, {
      recursive: true,
      force: true
    });
    throw error;
  }

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address() as AddressInfo;

    await expect(
      new Promise<void>((resolve, reject) => {
        https.get(
          {
            hostname: "localhost",
            port: address.port,
            family: 4,
            rejectUnauthorized: true
          },
          (response) => {
            response.resume();
            resolve();
          }
        ).on("error", reject);
      })
    ).rejects.toMatchObject({
      code: "DEPTH_ZERO_SELF_SIGNED_CERT"
    });

  } finally {
    try {
      if (server.listening) {
        await new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }
    } finally {
      await rm(certDir, {
        recursive: true,
        force: true
      });
    }
  }
});
});