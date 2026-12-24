import { readFileSync } from "fs";
import { join } from "path";

describe("admin users actions", () => {
  const html = readFileSync(
    join(process.cwd(), "public/admin-users.html"),
    "utf8"
  );

  it("apresenta confirmação antes de aprovar", () => {
    expect(html).toContain(
      'approveButton.addEventListener("click"'
    );

    expect(html).toContain(
      "Tem a certeza de que pretende aprovar"
    );
  });

  it("apresenta confirmação antes de rejeitar", () => {
    expect(html).toContain(
      'rejectButton.addEventListener("click"'
    );

    expect(html).toContain(
      "Tem a certeza de que pretende REJEITAR"
    );
  });

  it("mantém os botões sem pedidos POST", () => {
    expect(html).not.toContain('method: "POST"');
  });
});