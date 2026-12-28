import {
  extractMatchCandidates
} from "../../src/services/club-parser.service";

describe("club-parser.service", () => {

  it("extrai noticias de links em h3", () => {
    const html = `
      <h3>
        <a href="https://exemplo.pt/noticia-1">
          Clube anuncia novo treinador
        </a>
      </h3>
    `;

    const result = extractMatchCandidates(html);

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe(
      "Clube anuncia novo treinador"
    );
    expect(result[0].url).toBe(
      "https://exemplo.pt/noticia-1"
    );
  });

  it("extrai noticias de elementos article", () => {
    const html = `
      <article>
        <h2>
          <a href="https://exemplo.pt/noticia-2">
            Equipa prepara próximo encontro
          </a>
        </h2>
      </article>
    `;

    const result = extractMatchCandidates(html);

    expect(result).toHaveLength(1);
  });

  it("extrai noticias de titulos h2", () => {
    const html = `
      <h2>
        <a href="https://exemplo.pt/noticia-3">
          Clube confirma reforço para a equipa
        </a>
      </h2>
    `;

    const result = extractMatchCandidates(html);

    expect(result).toHaveLength(1);
  });

  it("ignora links de navegacao", () => {
    const html = `
      <h3>
        <a href="/login">
          Registar utilizador
        </a>
      </h3>
    `;

    const result = extractMatchCandidates(html);

    expect(result).toHaveLength(0);
  });

  it("elimina noticias duplicadas", () => {
    const html = `
      <h3>
        <a href="https://exemplo.pt/noticia-4">
          Clube apresenta novo equipamento
        </a>
      </h3>

      <h2>
        <a href="https://exemplo.pt/noticia-4">
          Clube apresenta novo equipamento
        </a>
      </h2>
    `;

    const result = extractMatchCandidates(html);

    expect(result).toHaveLength(1);
  });

  it("ignora links sem titulo relevante", () => {
    const html = `
      <h3>
        <a href="https://exemplo.pt/noticia">
          Ver mais
        </a>
      </h3>
    `;

    const result = extractMatchCandidates(html);

    expect(result).toHaveLength(0);
  });
  it("rejeita noticias de outro clube", () => {
    const html = `
      <h3>
        <a href="https://gdchaves.pt/noticia-gd-chaves">
          GD Chaves anuncia novidades para a equipa
        </a>
      </h3>
      <h3>
        <a href="https://scvila.pt/noticia-sc-vila-real">
          SC Vila Real anuncia novidades para a equipa
        </a>
      </h3>
    `;

    const result = extractMatchCandidates(
      html,
      "https://scvila.pt"
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.url).toBe(
      "https://scvila.pt/noticia-sc-vila-real"
    );
  });

});