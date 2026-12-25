import https from "node:https";
import type { AddressInfo } from "node:net";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

describe("club-fetch HTTPS expired certificate", () => {
  it("rejeita um certificado expirado", async () => {
    const certDir = await mkdtemp(
      path.join(tmpdir(), "afvr-expired-test-")
    );

    let server: ReturnType<typeof https.createServer> | undefined;

    try {
      const openssl = process.env.OPENSSL_BIN || "openssl";
      const keyPath = path.join(certDir, "server.key");
      const csrPath = path.join(certDir, "server.csr");
      const certPath = path.join(certDir, "server.crt");
      const configPath = path.join(certDir, "openssl-test.cnf");

      await writeFile(path.join(certDir, "index.txt"), "");
      await writeFile(path.join(certDir, "serial"), "1000\n");

      await writeFile(configPath, `
[ca]
default_ca = test_ca

[test_ca]
database = ${path.join(certDir, "index.txt").replace(/\\/g, "/")}
serial = ${path.join(certDir, "serial").replace(/\\/g, "/")}
new_certs_dir = ${certDir.replace(/\\/g, "/")}
default_md = sha256
policy = test_policy
x509_extensions = server_ext

[test_policy]
commonName = supplied

[server_ext]
subjectAltName = DNS:localhost
basicConstraints = CA:FALSE
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
`);

      execFileSync(openssl, [
        "req",
        "-new",
        "-newkey", "rsa:2048",
        "-nodes",
        "-keyout", keyPath,
        "-out", csrPath,
        "-subj", "/CN=localhost"
      ], {
        stdio: "ignore"
      });

      execFileSync(openssl, [
        "ca",
        "-selfsign",
        "-batch",
        "-config", configPath,
        "-keyfile", keyPath,
        "-in", csrPath,
        "-out", certPath,
        "-startdate", "20200101000000Z",
        "-enddate", "20200102000000Z"
      ], {
        stdio: "ignore"
      });

      const key = await readFile(keyPath);
      const cert = await readFile(certPath);

      server = https.createServer({ key, cert }, (_req, res) => {
        res.end("<html>Teste HTTPS</html>");
      });

      await new Promise<void>((resolve, reject) => {
        server!.once("error", reject);
        server!.listen(0, "127.0.0.1", resolve);
      });

      const address = server.address() as AddressInfo;

      await expect(
        new Promise<void>((resolve, reject) => {
          https.get({
            hostname: "localhost",
            port: address.port,
            family: 4,
            ca: cert,
            rejectUnauthorized: true
          }, (response) => {
            response.resume();
            resolve();
          }).on("error", reject);
        })
      ).rejects.toMatchObject({
        code: "CERT_HAS_EXPIRED"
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