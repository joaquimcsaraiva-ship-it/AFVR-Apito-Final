import {
  extractRegionalNewsCandidates,
  identifyClubsInRegionalNews,
  extractRegionalArticleBody,
  classifyRegionalClubRelevance
} from "../../src/services/regional-news-parser.service";

describe("regional-news-parser.service", () => {
  const baseUrl = "https://jornal.pt/desporto/";

  it("extrai títulos e URLs dos artigos", () => {
    const html = `
      <article>
        <h2>
          <a href="/noticia-1">
            Clube Teste vence campeonato distrital
          </a>
        </h2>
      </article>
    `;

    const articles = extractRegionalNewsCandidates(
      html,
      baseUrl
    );

    expect(articles).toHaveLength(1);

    expect(articles[0]).toEqual({
      title: "Clube Teste vence campeonato distrital",
      articleUrl: "https://jornal.pt/noticia-1",
      publishedAt: null
    });
  });

  it("extrai a data de publicação", () => {
    const html = `
      <article>
        <h2>
          <a href="/noticia-2">
            Equipa regional conquista nova vitória
          </a>
        </h2>
        <time datetime="2026-01-03T15:00:00Z">
          3 de janeiro
        </time>
      </article>
    `;

    const articles = extractRegionalNewsCandidates(
      html,
      baseUrl
    );

    expect(articles).toHaveLength(1);

    expect(articles[0].publishedAt).toEqual(
      new Date("2026-01-03T15:00:00Z")
    );
  });

  it("elimina URLs duplicados", () => {
    const html = `
      <article>
        <h2>
          <a href="/noticia-3">
            Clube Teste prepara nova temporada
          </a>
        </h2>
      </article>
      <article>
        <h3>
          <a href="/noticia-3">
            Clube Teste prepara nova temporada
          </a>
        </h3>
      </article>
    `;

    const articles = extractRegionalNewsCandidates(
      html,
      baseUrl
    );

    expect(articles).toHaveLength(1);
  });

  it("rejeita URLs com protocolos inválidos", () => {
    const html = `
      <article>
        <h2>
          <a href="javascript:alert(1)">
            Notícia regional com ligação inválida
          </a>
        </h2>
      </article>
    `;

    const articles = extractRegionalNewsCandidates(
      html,
      baseUrl
    );

    expect(articles).toHaveLength(0);
  });

  it("ignora títulos demasiado curtos", () => {
    const html = `
      <article>
        <h2>
          <a href="/curta">
            Futebol
          </a>
        </h2>
      </article>
    `;

    const articles = extractRegionalNewsCandidates(
      html,
      baseUrl
    );

    expect(articles).toHaveLength(0);
  });
  it("identifica um clube mencionado na notícia", () => {
    const clubs = [
      "GD Chaves",
      "SC Vila Real",
      "CDC Montalegre"
    ];

    const result = identifyClubsInRegionalNews(
      "GD Chaves conquista vitória importante",
      clubs
    );

    expect(result).toEqual(["GD Chaves"]);
  });
  it("reconhece nomes de clubes sem acentos", () => {
    const clubs = [
      "Associação Desportiva de São Pedro",
      "GD Chaves"
    ];

    const result = identifyClubsInRegionalNews(
      "Associacao Desportiva de Sao Pedro vence em casa",
      clubs
    );

    expect(result).toEqual([
      "Associação Desportiva de São Pedro"
    ]);
  });
  it("identifica vários clubes na mesma notícia", () => {
    const clubs = [
      "GD Chaves",
      "SC Vila Real",
      "CDC Montalegre"
    ];

    const result = identifyClubsInRegionalNews(
      "GD Chaves e SC Vila Real disputam jogo decisivo",
      clubs
    );

    expect(result).toEqual([
      "GD Chaves",
      "SC Vila Real"
    ]);
  });
  it("evita correspondências dentro de outras palavras", () => {
    const clubs = [
      "Real",
      "Chaves"
    ];

    const result = identifyClubsInRegionalNews(
      "O campeonato revela novos desafios",
      clubs
    );

    expect(result).toEqual([]);
  });
  it("devolve lista vazia quando não menciona clubes", () => {
    const clubs = [
      "GD Chaves",
      "SC Vila Real",
      "CDC Montalegre"
    ];

    const result = identifyClubsInRegionalNews(
      "Município anuncia novas obras na região",
      clubs
    );

    expect(result).toEqual([]);
  });
  it("aceita futebol e exclui outras modalidades", () => {
    const html = `
      <div class="td_module_wrap">
        <a class="td-post-category">Atletismo</a>
        <h3>
          <a href="/atletismo">
            Atleta regional conquista título nacional
          </a>
        </h3>
      </div>

      <div class="td_module_wrap">
        <a class="td-post-category">Futebol</a>
        <h3>
          <a href="/futebol">
            GD Chaves conquista vitória importante
          </a>
        </h3>
      </div>
    `;

    const articles = extractRegionalNewsCandidates(
      html,
      "https://jornal.pt"
    );

    expect(articles).toHaveLength(1);
    expect(articles[0].title).toBe(
      "GD Chaves conquista vitória importante"
    );
  });
  it("extrai apenas o conteúdo principal da notícia", () => {
    const html = `
      <nav>
        <p>Notícias e informações de outras secções do jornal.</p>
      </nav>

      <div class="td-post-content">
        <p>O SC Vila Real venceu o encontro e conquistou três pontos importantes.</p>
        <p>A equipa demonstrou qualidade durante toda a partida.</p>
        <p>Curto</p>
      </div>

      <aside>
        <p>Outras notícias relacionadas com clubes diferentes.</p>
      </aside>
    `;

    const content = extractRegionalArticleBody(html);

    expect(content).toContain("SC Vila Real venceu");
    expect(content).toContain("A equipa demonstrou qualidade");

    expect(content).not.toContain("Outras notícias");
    expect(content).not.toContain("Curto");
  });
  it("reconhece nomes alternativos dos clubes", () => {
    const result = identifyClubsInRegionalNews(
      "O Desportivo de Chaves venceu o encontro",
      ["GD Chaves", "SC Vila Real"]
    );

    expect(result).toEqual(["GD Chaves"]);
  });
  it("não confunde nomes de cidades com clubes", () => {
    const result = identifyClubsInRegionalNews(
      "Município de Vila Real anuncia novas obras em Chaves",
      ["SC Vila Real", "GD Chaves"]
    );

    expect(result).toEqual([]);
  });
  it("identifica SC Vila Real quando o texto apresenta a equipa", () => {
    const text = `
      Início de encontro muito movimentado.
      O Vila Real teve supremacia ofensiva e inaugurou o marcador.

      VILA REAL: João Ferreira; Diogo Sousa, Ricardo Guerra
      e Bernardo Garcia.
    `;

    const result = identifyClubsInRegionalNews(
      text,
      ["SC Vila Real", "GD Chaves"]
    );

    expect(result).toEqual(["SC Vila Real"]);
  });
  it("identifica Vilar Perdizes e Pedras Salgadas", () => {
    const text = `
      Vilar de Perdizes conseguiu a reviravolta.
      A partida começou com um golo do
      Juventude de Pedras Salgadas.
    `;

    const result = identifyClubsInRegionalNews(
      text,
      [
        "Gd Vilar Perdizes",
        "Juv. Pedras Salgadas Adrc",
        "Sc Régua"
      ]
    );

    expect(result).toEqual([
      "Gd Vilar Perdizes",
      "Juv. Pedras Salgadas Adrc"
    ]);
  });
  it("classifica como principal um clube mencionado no título", () => {
    const result = classifyRegionalClubRelevance(
      "GD Chaves conquista vitória importante",
      "O encontro terminou com três pontos para a equipa.",
      "GD Chaves"
    );

    expect(result).toBe("primary");
  });
  it("classifica como principal um clube protagonista com título genérico", () => {
    const result = classifyRegionalClubRelevance(
      "Jogo de sentido único",
      `O Vila Real dominou a partida e inaugurou o marcador.
       VILA REAL: João Ferreira; Diogo Sousa e Bernardo Garcia.`,
      "SC Vila Real"
    );

    expect(result).toBe("primary");
  });
  it("classifica como secundário um clube apenas mencionado", () => {
    const result = classifyRegionalClubRelevance(
      "Goleadas do Vila Real e Régua",
      `O Vila Real lidera o campeonato.
       O Vilar de Perdizes ocupa o terceiro lugar
       depois de vencer o Pedras Salgadas.`,
      "Gd Vilar Perdizes"
    );

    expect(result).toBe("secondary");
  });

  it("classifica Vilar de Perdizes como principal quando protagoniza o jogo", () => {
    const result = classifyRegionalClubRelevance(
      "Vitória importante na jornada",
      `O Vilar de Perdizes dominou a partida e venceu por 2-0.
       VILAR DE PERDIZES: João Silva; Pedro Costa e Miguel Sousa.`,
      "Gd Vilar Perdizes"
    );

    expect(result).toBe("primary");
  });
});
