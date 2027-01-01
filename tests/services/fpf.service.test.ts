import {
  extractFpfPhaseBlocks,
  extractFpfPhaseName,
  extractFpfPhaseNames,
  extractFpfSeriesBlocks,
  fetchFpfMatchDetail,
  fetchFpfMatchesForCompetition,
  listFpfCompetitions,
  parseStaticFixtures,
type FpfCompetition
} from "../../src/services/fpf.service";

function createMockFpfResponse(
  html: string,
  status = 200
): Response {
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8"
    }
  });
}

const competition: FpfCompetition = {

  fpfCompetitionId: 29925,
  seasonId: 106,
  season: "2026/2027",
  name: "Taça Distrital",
  sport: "football",
  detailsUrl: "https://centroderesultados-as-prd.azurewebsites.net/Competition/Details?competitionId=29925&seasonId=106"
};

describe("FPF static fixture parser", () => {
  it("keeps each FPF zone or series attached to its own fixture container", () => {
    const html = `
      <div id="htmlSerieId_1"><div class="title">ZONA-CENTRO</div>
        <div><a href="/Competition/GetClassificationAndMatchesByFixture?fixtureId=1">1</a></div>
      </div>
      <div id="htmlSerieId_2"><div class="title">ZONA-NORTE</div>
        <div><a href="/Competition/GetClassificationAndMatchesByFixture?fixtureId=2">1</a></div>
      </div>
    `;

    expect(extractFpfSeriesBlocks(html).map((block) => block.groupName)).toEqual([
      "Zona Centro",
      "Zona Norte"
    ]);
  });

  it("reads visible team, date, time and venue fields from match cards", () => {
    const html = `
      <h3>1º ENCONTRO - 15 NOVEMBRO 2026</h3>
      <div>JOGOS</div>
      <article>
        <span>Gd Boticas</span><span>15 NOV</span><time>10:00</time>
        <span>Academia Johnson Januário</span><div>Pavilhão Municipal Boticas</div>
      </article>
      <article>
        <div>Sc Cumieira 1 DEZ</div><span>14:30 Vidago Fc</span>
        <span>Campo Flávia</span>
      </article>
    `;

    const matches = parseStaticFixtures(html, competition);

    expect(matches).toHaveLength(2);
    expect(matches[0]).toMatchObject({
      homeTeam: "Gd Boticas",
      awayTeam: "Academia Johnson Januário",
      playedAt: "2026-11-15T10:00:00.000Z",
      venue: "Pavilhão Municipal Boticas",
      status: "scheduled"
    });
    expect(matches[1]).toMatchObject({
      homeTeam: "Sc Cumieira",
      awayTeam: "Vidago Fc",
      playedAt: "2026-12-01T14:30:00.000Z",
      venue: "Campo Flávia",
      status: "scheduled"
    });
    expect(matches.some((match) => match.homeTeam === "1º ENCONTRO -")).toBe(false);
  });

  it("ignores score tokens that appear where a home team should be", () => {
    const html = `
      <article><span>1 - 4</span><span>15 NOV</span><time>10:00</time>
        <span>Sport Clube De Vila Real</span>
      </article>
      <article><span>Gd Boticas</span><span>16 NOV</span><time>11:00</time>
        <span>Academia Johnson Januário</span>
      </article>
    `;

    const matches = parseStaticFixtures(html, competition);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ homeTeam: "Gd Boticas", awayTeam: "Academia Johnson Januário" });
  });
  it.each([
    ["<div>1.ª Fase</div>", "1.ª Fase"],
    ["<div>1ª Fase</div>", "1.ª Fase"],
    ["<div>Primeira Fase</div>", "1.ª Fase"],
    ["<h3>Liga de Ouro</h3>", "Liga de Ouro"],
    ["<span>LIGA DE PRATA</span>", "Liga de Prata"],
    ["<div>Liga de Bronze</div>", "Liga de Bronze"],
    ["<strong>Play-Off</strong>", "Play-Off"],
    ["<strong>Playoff</strong>", "Play-Off"]
  ])(
    "identifica fase FPF em %s",
    (html, expected) => {
      expect(
        extractFpfPhaseName(html)
      ).toBe(expected);
    }
  );

  it(
    "devolve null quando nao existe fase explicita",
    () => {
      const html = `
        <div>Zona Norte</div>
        <div>Jornada 10</div>
      `;

      expect(
        extractFpfPhaseName(html)
      ).toBeNull();
    }
  );

  it(
    "nao confunde serie com fase",
    () => {
      expect(
        extractFpfPhaseName(
          "<div>Série A</div>"
        )
      ).toBeNull();
    }
  );
  it(
    "identifica varias fases pela ordem da pagina",
    () => {
      const html = `
        <section>
          <h2>2.ª Fase</h2>
          <div>Classificação atual</div>
        </section>

        <section>
          <h2>1.ª Fase</h2>
          <div>Classificação anterior</div>
        </section>
      `;

      expect(
        extractFpfPhaseNames(html)
      ).toEqual([
        "2.ª Fase",
        "1.ª Fase"
      ]);
    }
  );

  it(
    "identifica ligas diferentes sem duplicar designacoes",
    () => {
      const html = `
        <h2>Liga de Ouro</h2>
        <div>LIGA DE OURO</div>
        <h2>Liga de Prata</h2>
        <h2>Liga de Bronze</h2>
      `;

      expect(
        extractFpfPhaseNames(html)
      ).toEqual([
        "Liga de Ouro",
        "Liga de Prata",
        "Liga de Bronze"
      ]);
    }
  );

  it(
    "identifica segunda fase",
    () => {
      expect(
        extractFpfPhaseNames(
          "<div>2ª Fase</div>"
        )
      ).toEqual(["2.ª Fase"]);
    }
  );

  it(
    "devolve lista vazia sem fase explicita",
    () => {
      expect(
        extractFpfPhaseNames(
          "<div>Série A</div>"
        )
      ).toEqual([]);
    }
  );
it("separa duas fases distintas pela ordem da pagina", () => {
  const html = `
  <div class="accordion">
    <div class="accordion-item">
      <div class="accordion-title">
        <div class="no-padding">
          2.ª Fase
        </div>
      </div>
      <div class="accordion-content">
        <div>JOGOS SEGUNDA ETAPA</div>
      </div>
    </div>

    <div class="accordion-item">
      <div class="accordion-title">
        <div class="no-padding">
          1.ª Fase
        </div>
      </div>
      <div class="accordion-content">
        <div>JOGOS PRIMEIRA ETAPA</div>
      </div>
    </div>
  </div>
`;

  const blocks = extractFpfPhaseBlocks(html);

  expect(blocks).toHaveLength(2);

  expect(blocks[0]).toMatchObject({
    phaseName: "2.ª Fase"
  });

  expect(blocks[0]?.markup)
  .toContain("JOGOS SEGUNDA ETAPA");

expect(blocks[0]?.markup)
  .not.toContain("JOGOS PRIMEIRA ETAPA");

  expect(blocks[1]).toMatchObject({
    phaseName: "1.ª Fase"
  });

  expect(blocks[1]?.markup)
  .toContain("JOGOS PRIMEIRA ETAPA");
});

it("separa Liga de Ouro e Liga de Prata", () => {
  const html = `
  <div class="accordion">
    <div class="accordion-item">
      <div class="accordion-title">
        <div>Liga de Ouro</div>
      </div>
      <div class="accordion-content">
        <p>JOGOS OURO</p>
      </div>
    </div>

    <div class="accordion-item">
      <div class="accordion-title">
        <div>Liga de Prata</div>
      </div>
      <div class="accordion-content">
        <p>JOGOS PRATA</p>
      </div>
    </div>
  </div>
`;

  const blocks = extractFpfPhaseBlocks(html);

  expect(
    blocks.map((block) => block.phaseName)
  ).toEqual([
    "Liga de Ouro",
    "Liga de Prata"
  ]);
});

it("mantem toda a pagina quando nao existe fase explicita", () => {
  const html = `
    <div>
      <h2>Série A</h2>
      <p>JOGOS</p>
    </div>
  `;

  const blocks = extractFpfPhaseBlocks(html);

  expect(blocks).toHaveLength(1);
  expect(blocks[0]?.phaseName).toBeNull();
  expect(blocks[0]?.markup).toBe(html);
});
it("nao cria nova fase por texto descritivo dentro do bloco", () => {
  const html = `
    <section>
      <h2>2.ª Fase</h2>
      <p>Informação sobre a segunda fase da competição.</p>
      <div>JOGOS</div>
    </section>
  `;

  const blocks = extractFpfPhaseBlocks(html);

  expect(blocks).toHaveLength(1);
  expect(blocks[0]?.phaseName).toBe("2.ª Fase");
});
it("propaga phaseName e groupName para jogos estaticos", () => {
  const html = `
    <article>
      <span>Equipa Casa</span>
      <span>15 NOV</span>
      <time>10:00</time>
      <span>Equipa Fora</span>
      <span>Campo Municipal</span>
    </article>
  `;

  const matches = parseStaticFixtures(
    html,
    competition,
    "Série A",
    "1.ª Fase"
  );

  expect(matches).toHaveLength(1);

  expect(matches[0]).toMatchObject({
    phaseName: "1.ª Fase",
    groupName: "Série A",
    homeTeam: "Equipa Casa",
    awayTeam: "Equipa Fora"
  });
});
  it("recusa URL que nao corresponde a uma ficha de jogo FPF", async () => {
    await expect(
      fetchFpfMatchDetail(
        "https://centroderesultados-as-prd.azurewebsites.net/Competition/Details?competitionId=29925"
      )
    ).rejects.toThrow(
      "O endereço não corresponde a uma ficha de jogo FPF."
    );
  });
  it("obtem e interpreta a ficha de um jogo FPF", async () => {
    const html = `
      <div class="section-title game-resume">
        <div>
          <img src="/Club/Logo/3421" />
        </div>
        <div>
          <strong>Equipa Casa</strong>
        </div>
        <div>
          <strong>2 - 1</strong>
        </div>
        <div>
          <strong>Equipa Fora</strong>
        </div>
        <div>
          <img src="/Club/Logo/2711" />
        </div>
      </div>
    `;

const fetchSpy =
  jest.spyOn(globalThis, "fetch")
    .mockResolvedValue(
      createMockFpfResponse(html)
    );

    try {
      const result =
        await fetchFpfMatchDetail(
          "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=12345"
        );

      expect(fetchSpy)
        .toHaveBeenCalledTimes(1);

      expect(result).toMatchObject({
        homeTeam: "Equipa Casa",
        awayTeam: "Equipa Fora",
        homeFpfClubId: 3421,
        awayFpfClubId: 2711,
        homeScore: 2,
        awayScore: 1
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });
it(
  "repete leitura do catalogo quando a primeira resposta nao contem competicoes",
  async () => {
    const invalidHtml = `
      <html>
        <body>
          <div>Resposta temporaria da FPF</div>
        </body>
      </html>
    `;

    const validHtml = `
      <html>
        <body>
          <div>2026/2027</div>
          <a href="/Competition/Details?competitionId=30614&seasonId=106">
            Campeonato Distrital da Divisao de Honra
          </a>
        </body>
      </html>
    `;

    const fetchSpy =
      jest.spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(
          createMockFpfResponse(invalidHtml)
        )
        .mockResolvedValueOnce(
          createMockFpfResponse(validHtml)
        );

    try {
      const result =
        await listFpfCompetitions(236, 106);

      expect(fetchSpy)
        .toHaveBeenCalledTimes(2);

      expect(result).toHaveLength(1);

      expect(result[0]).toMatchObject({
        fpfCompetitionId: 30614,
        seasonId: 106,
        season: "2026/2027",
        name:
          "Campeonato Distrital da Divisao de Honra"
      });
    } finally {
      fetchSpy.mockRestore();
    }
  }
);
it(
  "falha depois de duas respostas sem competicoes",
  async () => {
    const invalidHtml = `
      <html>
        <body>
          <div>Resposta temporaria da FPF</div>
        </body>
      </html>
    `;

    const fetchSpy =
      jest.spyOn(globalThis, "fetch")
        .mockImplementation(async () =>
          createMockFpfResponse(invalidHtml)
        );

    try {
      await expect(
        listFpfCompetitions(236, 106)
      ).rejects.toThrow(
        "Não foi possível ler competições no catálogo da FPF."
      );

      expect(fetchSpy)
        .toHaveBeenCalledTimes(2);
    } finally {
      fetchSpy.mockRestore();
    }
  }
);
it(
  "deteta pagina de manutencao da FPF mesmo com resposta 200",
  async () => {
    const maintenanceHtml = `
      <html>
        <body>
          <section class="body site-offline">
            <h1>Manutenção</h1>
            <p>
              Pedimos desculpa, mas tivemos de descer aos balneários.
            </p>
          </section>
        </body>
      </html>
    `;

    const fetchSpy =
      jest.spyOn(globalThis, "fetch")
        .mockResolvedValue(
          createMockFpfResponse(maintenanceHtml)
        );

    try {
      await expect(
        listFpfCompetitions(236, 106)
      ).rejects.toThrow(
        "Centro de Resultados da FPF encontra-se em manutenção."
      );
    } finally {
      fetchSpy.mockRestore();
    }
  }
);
});
describe("FPF - identidade dos jogos", () => {
  it("preserva dois jogos entre as mesmas equipas no mesmo dia com horas diferentes", () => {
    const html = `
      <article>
        <span>AD Flaviense</span>
        <span>21 NOV</span>
        <time>10:30</time>
        <span>GD Chaves</span>
      </article>
      <article>
        <span>AD Flaviense</span>
        <span>21 NOV</span>
        <time>11:30</time>
        <span>GD Chaves</span>
      </article>
    `;

    const matches = parseStaticFixtures(html, competition);

    expect(matches).toHaveLength(2);

    expect(matches.map((match) => match.playedAt)).toEqual([
      "2026-11-21T10:30:00.000Z",
      "2026-11-21T11:30:00.000Z"
    ]);

    expect(matches[0]?.fpfMatchId).not.toBe(
      matches[1]?.fpfMatchId
    );
  });
});

describe("FPF - contagem de jogos ignorados", () => {
  it("nao contabiliza referencias duplicadas como jogos ignorados", async () => {
    const html = `
      <div>
        <a href="/Match/GetMatchInformation?matchId=12345">
          <span class="home">Equipa Casa</span>
          <span class="date">15 NOV</span>
          <span class="away">Equipa Fora</span>
        </a>

        <a href="/Match/GetMatchInformation?matchId=12345">
          <span class="home">Equipa Casa</span>
          <span class="date">15 NOV</span>
          <span class="away">Equipa Fora</span>
        </a>
      </div>
    `;

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        createMockFpfResponse(html)
      );

    try {
      const result = await fetchFpfMatchesForCompetition(competition);

      expect(result.matches).toHaveLength(1);
      expect(result.matches[0]?.fpfMatchId).toBe(12345);
      expect(result.skipped).toBe(0);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
describe("FPF - validacao de identificadores", () => {
  it("rejeita identificadores FPF invalidos", async () => {
    const html = `
      <div>
        <a href="/Match/GetMatchInformation">
          <span class="home">Equipa A</span>
          <span class="away">Equipa B</span>
        </a>

        <a href="/Match/GetMatchInformation?matchId=0">
          <span class="home">Equipa C</span>
          <span class="away">Equipa D</span>
        </a>

        <a href="/Match/GetMatchInformation?matchId=-5">
          <span class="home">Equipa E</span>
          <span class="away">Equipa F</span>
        </a>

        <a href="/Match/GetMatchInformation?matchId=abc">
          <span class="home">Equipa G</span>
          <span class="away">Equipa H</span>
        </a>

        <a href="/Match/GetMatchInformation?matchId=12345">
          <span class="home">Equipa Valida Casa</span>
          <span class="away">Equipa Valida Fora</span>
        </a>
      </div>
    `;

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        createMockFpfResponse(html)
      );

    try {
      const result = await fetchFpfMatchesForCompetition(competition);

      expect(result.matches).toHaveLength(1);
      expect(result.matches[0]?.fpfMatchId).toBe(12345);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
describe("FPF - reconciliacao de reagendamentos", () => {
  it("prefere jogo oficial a agendamento sintetico de outra data", async () => {
    const html = `
      <div>
        <a href="/Match/GetMatchInformation?matchId=2586455">
          <span class="home">Gd Vilar Perdizes</span>
          <span class="date">19 DEZ</span>
          <span class="away">Juv. Pedras Salgadas Adrc</span>
          <span class="score">2 - 1</span>
        </a>

        <article>
          <span>Gd Vilar Perdizes</span>
          <span>20 DEZ</span>
          <time>15:00</time>
          <span>Juv. Pedras Salgadas Adrc</span>
          <span>Campo Lage</span>
        </article>
      </div>
    `;

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        createMockFpfResponse(html)
      );

    try {
      const result = await fetchFpfMatchesForCompetition({
        ...competition,
        fpfCompetitionId: 29882
      });

      const matches = result.matches.filter(
        (match) =>
          match.homeTeam === "Gd Vilar Perdizes" &&
          match.awayTeam === "Juv. Pedras Salgadas Adrc"
      );

      expect(matches).toHaveLength(1);
      expect(matches[0]?.fpfMatchId).toBe(2586455);
      expect(matches[0]?.status).toBe("played");
      expect(matches[0]?.homeScore).toBe(2);
      expect(matches[0]?.awayScore).toBe(1);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
describe("FPF - protecao contra reconciliacao ambigua", () => {
  it("preserva jogo sintetico quando existem dois jogos oficiais proximos", async () => {
    const html = `
      <div>
        <a href="/Match/GetMatchInformation?matchId=2586455">
          <span class="home">Gd Vilar Perdizes</span>
          <span class="date">19 DEZ</span>
          <span class="away">Juv. Pedras Salgadas Adrc</span>
          <span class="score">2 - 1</span>
        </a>

        <a href="/Match/GetMatchInformation?matchId=2586456">
          <span class="home">Gd Vilar Perdizes</span>
          <span class="date">22 DEZ</span>
          <span class="away">Juv. Pedras Salgadas Adrc</span>
          <span class="score">1 - 0</span>
        </a>

        <article>
          <span>Gd Vilar Perdizes</span>
          <span>20 DEZ</span>
          <time>15:00</time>
          <span>Juv. Pedras Salgadas Adrc</span>
          <span>Campo Lage</span>
        </article>
      </div>
    `;

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        createMockFpfResponse(html)
      );

    try {
      const result = await fetchFpfMatchesForCompetition({
        ...competition,
        fpfCompetitionId: 29882
      });

      const matches = result.matches.filter(
        (match) =>
          match.homeTeam === "Gd Vilar Perdizes" &&
          match.awayTeam === "Juv. Pedras Salgadas Adrc"
      );

      expect(matches).toHaveLength(3);

      expect(matches.map((match) => match.fpfMatchId)).toEqual(
        expect.arrayContaining([
          2586455,
          2586456,
          2898528092
        ])
      );
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
describe("FPF - limite de tamanho HTML", () => {
  it("rejeita HTML superior a 2 MB", async () => {
    const oversizedHtml =
      "<html><body>" +
      "A".repeat(2 * 1024 * 1024) +
      "</body></html>";

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        createMockFpfResponse(oversizedHtml)
      );

    try {
      await expect(
        fetchFpfMatchDetail(
          "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=12345"
        )
      ).rejects.toThrow("FPF_HTML_TOO_LARGE");
    } finally {
      fetchSpy.mockRestore();
    }
  });
  it("cancela a leitura quando o HTML ultrapassa 2 MB", async () => {
    let cancelled = false;

    const oversizedChunk =
      new Uint8Array(2 * 1024 * 1024 + 1);

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(oversizedChunk);
      },
      cancel() {
        cancelled = true;
      }
    });

    const response = new Response(stream, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8"
      }
    });

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(response);

    try {
      await expect(
        fetchFpfMatchDetail(
          "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=12345"
        )
      ).rejects.toThrow("FPF_HTML_TOO_LARGE");

      expect(cancelled).toBe(true);
    } finally {
      fetchSpy.mockRestore();
    }
  });
  it("rejeita respostas que nao sejam HTML", async () => {
    const response = new Response(
      JSON.stringify({ status: "ok" }),
      {
        status: 200,
        headers: {
          "content-type": "application/json"
        }
      }
    );

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(response);

    try {
      await expect(
        fetchFpfMatchDetail(
          "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=12345"
        )
      ).rejects.toThrow("FPF_INVALID_CONTENT_TYPE");
    } finally {
      fetchSpy.mockRestore();
    }
  });
  it("bloqueia redirecionamentos HTTP da FPF", async () => {
    const response = new Response(null, {
      status: 302,
      headers: {
        location: "https://example.com/redirect"
      }
    });

    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(response);

    try {
      await expect(
        fetchFpfMatchDetail(
          "https://centroderesultados-as-prd.azurewebsites.net/Match/GetMatchInformation?matchId=12345"
        )
      ).rejects.toThrow("A FPF respondeu com o estado 302.");

      expect(fetchSpy).toHaveBeenCalledWith(
        expect.any(URL),
        expect.objectContaining({
          redirect: "manual"
        })
      );

      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }
  });
});