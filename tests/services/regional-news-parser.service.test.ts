import {
  extractRegionalNewsCandidates,
  identifyClubsInRegionalNews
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
});