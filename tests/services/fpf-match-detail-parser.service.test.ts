import fs from "node:fs";
import { parseFpfMatchDetail } from "../../src/services/fpf-match-detail-parser.service";

describe("parseFpfMatchDetail", () => {
  it("extrai os dados principais da ficha FPF", () => {
    const html = `
      <div class="section-title game-resume">
        <div>
          <img src="/Club/Logo/3421" alt="Sc MesÃ£o Frio" />
        </div>
        <div>
          <strong>Sc MesÃ£o Frio</strong>
        </div>
        <div>
          <strong>2 - 1</strong>
        </div>
        <div>
          <strong>Juv. Pedras Salgadas Adrc</strong>
        </div>
        <div>
          <img src="/Club/Logo/2711" alt="Juv. Pedras Salgadas Adrc" />
        </div>
      </div>

      <div class="info-time-place">
        Data: 06-09-2026 Hora: 17:00 EstÃ¡dio: Estadio Municipal De Mesao Frio
      </div>
    `;

    const result = parseFpfMatchDetail(html);

    expect(result.homeTeam).toBe("Sc MesÃ£o Frio");
    expect(result.awayTeam).toBe(
      "Juv. Pedras Salgadas Adrc"
    );

    expect(result.homeFpfClubId).toBe(3421);
    expect(result.awayFpfClubId).toBe(2711);

    expect(result.homeScore).toBe(2);
    expect(result.awayScore).toBe(1);

    expect(result.playedAtText).toBe(
      "06-09-2026 17:00"
    );

    expect(result.venue).toBe(
      "Estadio Municipal De Mesao Frio"
    );
  });

  it("extrai titulares e identificadores FPF dos atletas", () => {
    const html = `
      <section>
        <div class="title-bar">
          <div>Equipas Iniciais</div>
        </div>
      <div class="lineup-team home-team">
        <div class="player">
          <div class="photo">
            <img src="/Player/Logo/4534238" />
          </div>
          <strong>2</strong>
          Daniel Pereira
        </div>

        <div class="player">
          <div class="photo">
            <img src="/Player/Logo/4534206" />
          </div>
          <strong>5</strong>
          Duarte Martins
        </div>
      </div>

              <div class="lineup-team away-team">
          <div class="player">
            <div class="photo">
              <img src="/Player/Logo/999001" />
            </div>
            <strong>7</strong>
            Jogador Visitante
          </div>
        </div>
      </section>
    `;

    const result = parseFpfMatchDetail(html);

    expect(result.players).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fpfPlayerId: 4534238,
          team: "home",
          role: "starter",
          shirtNumber: 2,
          name: "Daniel Pereira"
        }),
        expect.objectContaining({
          fpfPlayerId: 4534206,
          team: "home",
          role: "starter",
          shirtNumber: 5,
          name: "Duarte Martins"
        }),
        expect.objectContaining({
          fpfPlayerId: 999001,
          team: "away",
          role: "starter",
          shirtNumber: 7,
          name: "Jogador Visitante"
        })
      ])
    );

    expect(result.players).toHaveLength(3);
  });
  it("extrai suplentes das duas equipas", () => {
    const html = `
      <section>
        <div class="title-bar">
          <div>Suplentes</div>
        </div>
      <div class="lineup-team home-team">
        <div class="player">
          <div class="photo">
            <img src="/Player/Logo/111001" />
          </div>
          <strong>12</strong>
          Suplente Casa
        </div>
      </div>

      <div class="lineup-team away-team">
        <div class="player">
          <div class="photo">
            <img src="/Player/Logo/222002" />
          </div>
          <strong>18</strong>
          Suplente Visitante
        </div>
      </div>
    `;

    const result =
      parseFpfMatchDetail(html);

    expect(result.players).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fpfPlayerId: 111001,
          team: "home",
          role: "substitute",
          shirtNumber: 12,
          name: "Suplente Casa"
        }),
        expect.objectContaining({
          fpfPlayerId: 222002,
          team: "away",
          role: "substitute",
          shirtNumber: 18,
          name: "Suplente Visitante"
        })
      ])
    );

    expect(result.players).toHaveLength(2);
  });
  it("extrai um golo da cronologia do jogo", () => {
    const html = `
      <div class="timeline">
        <div class="timeline-title">
          1ª Parte
        </div>

        <div>
          <div class="timeline-item">
            <div class="top-tag">23'</div>

            <div class="icon">
              <img src="/images/icon-goal.png" />
            </div>

            <div class="bottom-tag">
              <strong>Jogador Marcador</strong>
              1 - 0
            </div>
          </div>
        </div>
      </div>
    `;

    const result =
      parseFpfMatchDetail(html);

    expect(result.events).toHaveLength(1);

    expect(result.events[0]).toMatchObject({
      type: "goal",
      period: "first_half",
      minute: 23,
      addedTime: null,
      minuteLabel: "23'",
      playerName: "Jogador Marcador",
      homeScore: 1,
      awayScore: 0
    });
  });
  it("extrai resultado quando a FPF usa travessao", () => {
    const html = `
      <div class="section-title game-resume">
        <div>
          <strong>Equipa A</strong>
        </div>
        <div>
          <strong>3 – 2</strong>
        </div>
        <div>
          <strong>Equipa B</strong>
        </div>
      </div>
    `;

    const result =
      parseFpfMatchDetail(html);

    expect(result.homeScore).toBe(3);
    expect(result.awayScore).toBe(2);
  });
  it("extrai uma substituicao da cronologia do jogo", () => {
    const html = `
      <div class="timeline">
        <div class="timeline-title">
          2ª Parte
        </div>

        <div>
          <div class="timeline-item">
            <div class="top-tag">67'</div>

            <div class="icon">
              <img src="/images/icon-substitution.png" />
            </div>

            <div class="bottom-tag">
              <span class="in">Jogador que entra</span>
              <span class="out">Jogador que sai</span>
            </div>
          </div>
        </div>
      </div>
    `;

    const result =
      parseFpfMatchDetail(html);

    expect(result.events).toHaveLength(1);

    expect(result.events[0]).toMatchObject({
      type: "substitution",
      period: "second_half",
      minute: 67,
      addedTime: null,
      minuteLabel: "67'",
      playerName: null,
      playerInName: "Jogador que entra",
      playerOutName: "Jogador que sai",
      homeScore: null,
      awayScore: null
    });
  });
  it("extrai minuto e tempo de compensacao", () => {
    const html = `
      <div class="timeline">
        <div class="timeline-title">
          1ª Parte
        </div>

        <div>
          <div class="timeline-item">
            <div class="top-tag">45' + 2'</div>

            <div class="icon">
              <img src="/images/icon-yellow-card.png" />
            </div>

            <div class="bottom-tag">
              <strong>Jogador Advertido</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    const result =
      parseFpfMatchDetail(html);

    expect(result.events).toHaveLength(1);

    expect(result.events[0]).toMatchObject({
      type: "yellow_card",
      period: "first_half",
      minute: 45,
      addedTime: 2,
      minuteLabel: "45' + 2'",
      playerName: "Jogador Advertido"
    });

    expect(result.events[0].addedTime)
      .toBe(2);
  });

  it("extrai suplentes e respetivos identificadores FPF", () => {
    const html = `
      <section>
        <div class="title-bar">
          <div>Suplentes</div>
        </div>
      <div class="lineup-team home-team">
        <div class="player">
          <div class="photo">
            <img src="/Player/Logo/4535001" />
          </div>
          <strong>12</strong>
          Fernando Sousa
        </div>

        <div class="player">
          <div class="photo">
            <img src="/Player/Logo/4535002" />
          </div>
          <strong>18</strong>
          Pedro Queiros
        </div>
      </div>
    `;

    const result = parseFpfMatchDetail(html);

    expect(result.players).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fpfPlayerId: 4535001,
          team: "home",
          role: "substitute",
          shirtNumber: 12,
          name: "Fernando Sousa"
        }),
        expect.objectContaining({
          fpfPlayerId: 4535002,
          team: "home",
          role: "substitute",
          shirtNumber: 18,
          name: "Pedro Queiros"
        })
      ])
    );

    expect(result.players).toHaveLength(2);
  });

  it("extrai um cartao amarelo da cronologia do jogo", () => {
    const html = `
      <div class="timeline">
        <div class="timeline-title">
          1ª parte
        </div>

        <div>
          <div class="timeline-item">
            <span class="tag top-tag dark arrow">11'</span>

            <span class="icon small-icon">
              <img src="/Images/icon-yellow-card.png" />
            </span>

            <span class="tag bottom-tag dark arrow">
              <strong>Rogerio Martins</strong>
            </span>
          </div>
        </div>
      </div>
    `;

    const result = parseFpfMatchDetail(html);

    expect(result.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "yellow_card",
          period: "first_half",
          minute: 11,
          addedTime: null,
          playerName: "Rogerio Martins"
        })
      ])
    );
  });

  it("extrai a cronologia completa por ordem", () => {
    const html = `
      <div class="timeline">
        <div class="timeline-title">1ª parte</div>
        <div>
          <div class="timeline-item">
            <span class="tag top-tag dark arrow">11'</span>
            <span class="icon small-icon">
              <img src="/Images/icon-yellow-card.png" />
            </span>
            <span class="tag bottom-tag dark arrow">
              <strong>Rogerio Martins</strong>
            </span>
          </div>
        </div>

        <div class="timeline-title">2ª parte</div>
        <div>
          <div class="timeline-item">
            <span class="tag top-tag dark arrow">53'</span>
            <span class="icon small-icon">
              <img src="/Images/icon-goal.png" />
            </span>
            <span class="tag bottom-tag dark arrow">
              1 - 0 <strong>Rogerio Martins</strong>
            </span>
          </div>

          <div class="timeline-item">
            <span class="tag top-tag dark arrow">62'</span>
            <span class="icon small-icon">
              <img src="/Images/icon-substitution.png" />
            </span>
            <span class="tag bottom-tag substitution-tag dark arrow">
              <span class="in">Pedro Queiros</span>
              <span class="out">Diogo Lopes</span>
            </span>
          </div>

          <div class="timeline-item">
            <span class="tag top-tag dark arrow">80'</span>
            <span class="icon small-icon">
              <img src="/Images/icon-yellow-card.png" />
            </span>
            <span class="tag bottom-tag dark arrow">
              <strong>Pedro Queiros</strong>
            </span>
          </div>

          <div class="timeline-item">
            <span class="tag top-tag dark arrow">87'</span>
            <span class="icon small-icon">
              <img src="/Images/icon-goal.png" />
            </span>
            <span class="tag bottom-tag dark arrow">
              1 - 1 <strong>Rui Magalhaes</strong>
            </span>
          </div>

          <div class="timeline-item">
            <span class="tag top-tag dark arrow">90' +2</span>
            <span class="icon small-icon">
              <img src="/Images/icon-goal.png" />
            </span>
            <span class="tag bottom-tag dark arrow">
              2 - 1 <strong>Pedro Queiros</strong>
            </span>
          </div>
        </div>
      </div>
    `;

    const result = parseFpfMatchDetail(html);

    expect(result.events).toHaveLength(6);

    expect(
      result.events.map((event) => ({
        type: event.type,
        period: event.period,
        minute: event.minute,
        addedTime: event.addedTime
      }))
    ).toEqual([
      {
        type: "yellow_card",
        period: "first_half",
        minute: 11,
        addedTime: null
      },
      {
        type: "goal",
        period: "second_half",
        minute: 53,
        addedTime: null
      },
      {
        type: "substitution",
        period: "second_half",
        minute: 62,
        addedTime: null
      },
      {
        type: "yellow_card",
        period: "second_half",
        minute: 80,
        addedTime: null
      },
      {
        type: "goal",
        period: "second_half",
        minute: 87,
        addedTime: null
      },
      {
        type: "goal",
        period: "second_half",
        minute: 90,
        addedTime: 2
      }
    ]);

    expect(result.events[1]).toEqual(
      expect.objectContaining({
        playerName: "Rogerio Martins",
        homeScore: 1,
        awayScore: 0
      })
    );

    expect(result.events[2]).toEqual(
      expect.objectContaining({
        playerInName: "Pedro Queiros",
        playerOutName: "Diogo Lopes"
      })
    );

    expect(result.events[5]).toEqual(
      expect.objectContaining({
        playerName: "Pedro Queiros",
        homeScore: 2,
        awayScore: 1
      })
    );
  });
  it("interpreta a fixture real FPF 2586317 sem perder jogadores ou cronologia", () => {
    const html = fs.readFileSync(
      "tests/fixtures/fpf-match-2586317.html",
      "utf8"
    );

    const result = parseFpfMatchDetail(html);

    expect(result).toMatchObject({
      homeTeam: "Sc Mesão Frio",
      awayTeam: "Juv. Pedras Salgadas Adrc",
      homeFpfClubId: 3421,
      awayFpfClubId: 2711,
      homeScore: 2,
      awayScore: 1,
      playedAtText: "06-09-2026 17:00",
      venue: "Estadio Municipal De Mesao Frio"
    });

    expect(result.players).toHaveLength(35);

    expect(
      result.players.filter(
        (player) => player.team === "home"
      )
    ).toHaveLength(18);

    expect(
      result.players.filter(
        (player) => player.team === "away"
      )
    ).toHaveLength(17);

    expect(
      result.players.filter(
        (player) => player.role === "starter"
      )
    ).toHaveLength(22);

    expect(
      result.players.filter(
        (player) => player.role === "substitute"
      )
    ).toHaveLength(13);

    expect(result.events).toHaveLength(20);

    const goals = result.events.filter(
      (event) => event.type === "goal"
    );

    expect(goals).toHaveLength(3);

    expect(goals).toEqual([
      expect.objectContaining({
        period: "second_half",
        minute: 53,
        addedTime: null,
        playerName: "Rogerio Martins",
        homeScore: 1,
        awayScore: 0
      }),
      expect.objectContaining({
        period: "second_half",
        minute: 87,
        addedTime: null,
        playerName: "Rui Magalhaes",
        homeScore: 1,
        awayScore: 1
      }),
      expect.objectContaining({
        period: "second_half",
        minute: 90,
        addedTime: 2,
        playerName: "Pedro Queiros",
        homeScore: 2,
        awayScore: 1
      })
    ]);

    expect(
      result.events.filter(
        (event) => event.type === "start"
      )
    ).toHaveLength(2);

    expect(
      result.events.filter(
        (event) => event.type === "end"
      )
    ).toHaveLength(2);
  });
});
