(() => {
  const $ = (selector) =>
    document.querySelector(selector);

  const params =
    new URLSearchParams(window.location.search);

  const matchId = Number(params.get("id"));

  const summary = $("#matchSummary");

  if (
    !Number.isSafeInteger(matchId) ||
    matchId <= 0
  ) {
    summary.textContent =
      "Identificador do jogo inválido.";
    return;
  }

  async function loadMatchDetails() {
    const header = $("#matchHeader");

    if (!header) return;
    try {
      const matchResponse = await fetch(
        `/api/results/${matchId}`
      );

      if (!matchResponse.ok) {
        throw new Error(
          "Não foi possível carregar os dados do jogo."
        );
      }

      const match = await matchResponse.json();

      console.log("MATCH_GENERAL_LOADED", match);
      const escapeHtml = (value) =>
        String(value ?? "").replace(
          /[&<>"']/g,
          (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
          })[char]
        );

      const score =
        match.homeScore != null &&
        match.awayScore != null
          ? `${match.homeScore} - ${match.awayScore}`
          : "Por jogar";

      const date = match.playedAt
        ? new Date(match.playedAt).toLocaleDateString("pt-PT", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            timeZone: "Europe/Lisbon"
          })
        : "Data indisponível";

      const homeLogo = window.AFVRClubLogos?.get(match.homeTeam);
      const awayLogo = window.AFVRClubLogos?.get(match.awayTeam);

      const renderMatchTeam = (teamName, logo) => `
        <span class="match-details-team">
          ${logo ? `
            <img
              class="match-details-team-logo"
              src="${escapeHtml(logo.src)}"
              alt=""
              loading="lazy"
            >
          ` : ""}
          <span class="match-details-team-name">
            ${escapeHtml(teamName)}
          </span>
        </span>
      `;

      header.innerHTML = `
        <div class="match-details-summary">
          <h3>
            ${renderMatchTeam(match.homeTeam, homeLogo)}
            <span class="match-details-score">
              ${escapeHtml(score)}
            </span>
            ${renderMatchTeam(match.awayTeam, awayLogo)}
          </h3>

          <p>📅 ${escapeHtml(date)}</p>
          <p>📍 ${escapeHtml(match.venue || "Campo não indicado")}</p>
        </div>
      `;

      const response = await fetch(
        `/api/results/${matchId}/details`
      );

      if (!response.ok) {
        throw new Error(
          "Não foi possível carregar a ficha."
        );
      }

      const details = await response.json();

      const players = Array.isArray(details.players)
        ? details.players
        : [];
      const lineups = $("#matchLineups");

      if (!lineups) {
        throw new Error(
          "Área das constituições não encontrada."
        );
      }
      const homeStarters = players.filter(
        player =>
          player.team === "home" &&
          player.role === "starter"
      );

      const homeSubstitutes = players.filter(
        player =>
          player.team === "home" &&
          player.role === "substitute"
      );

      const awayStarters = players.filter(
        player =>
          player.team === "away" &&
          player.role === "starter"
      );

      const awaySubstitutes = players.filter(
        player =>
          player.team === "away" &&
          player.role === "substitute"
      );
      const renderPlayerList = (list) => {
        if (!list.length) {
          return "<p>Sem jogadores registados.</p>";
        }

        return `
          <ul class="match-player-list">
${list.map(player => `
  <li>
    <span
      class="match-player-avatar"
      aria-hidden="true"
    >
      👤
    </span>

    <span class="match-player-number">
      ${escapeHtml(player.shirtNumber ?? "-")}
    </span>

    <span class="match-player-name">
  ${
    Number.isSafeInteger(Number(player.fpfPlayerId)) &&
    Number(player.fpfPlayerId) > 0
      ? `<a
           href="/player.html?id=${encodeURIComponent(player.fpfPlayerId)}"
           class="match-player-link"
         >${escapeHtml(player.name)}</a>`
      : escapeHtml(player.name)
  }
</span>
  </li>
`).join("")}
          </ul>
        `;
      };
      lineups.innerHTML = `
        <div class="match-lineups-grid">
          <section class="match-lineup-team">
            <h3>${escapeHtml(match.homeTeam)}</h3>
            <h4>Titulares (${homeStarters.length})</h4>
            ${renderPlayerList(homeStarters)}
            <h4>Suplentes (${homeSubstitutes.length})</h4>
            ${renderPlayerList(homeSubstitutes)}
          </section>

          <section class="match-lineup-team">
            <h3>${escapeHtml(match.awayTeam)}</h3>
            <h4>Titulares (${awayStarters.length})</h4>
            ${renderPlayerList(awayStarters)}
            <h4>Suplentes (${awaySubstitutes.length})</h4>
            ${renderPlayerList(awaySubstitutes)}
          </section>
        </div>
      `;

      const events = Array.isArray(details.events)
        ? details.events
        : [];
      const goals = events.filter(
        event => event.type === "goal"
      );

      const yellowCards = events.filter(
        event => event.type === "yellow_card"
      );

      const redCards = events.filter(
        event => event.type === "red_card"
      );
      const renderEventList = (list) => {
        if (!list.length) {
          return "<p>Sem acontecimentos registados.</p>";
        }

        return `
          <ul class="match-event-list">
            ${list.map(event => `
              <li>
                <span class="match-event-minute">
                  ${escapeHtml(event.minuteLabel ?? "-")}
                </span>
                <span class="match-event-player">
                  ${escapeHtml(event.playerName || "Jogador não identificado")}
                </span>
              </li>
            `).join("")}
          </ul>
        `;
      };
      const goalsCards = $("#matchGoalsCards");

      if (goalsCards) {
        goalsCards.innerHTML = `
          <div class="match-events-groups">
            <section>
              <h3>⚽ Golos (${goals.length})</h3>
              ${renderEventList(goals)}
            </section>

            <section>
              <h3>🟨 Cartões amarelos (${yellowCards.length})</h3>
              ${renderEventList(yellowCards)}
            </section>

            <section>
              <h3>🟥 Cartões vermelhos (${redCards.length})</h3>
              ${renderEventList(redCards)}
            </section>
          </div>
        `;
      }
      const substitutions = events.filter(
        event => event.type === "substitution"
      );

      const substitutionsPanel = $("#matchSubstitutions");

      if (substitutionsPanel) {
        substitutionsPanel.innerHTML = substitutions.length
          ? `
            <ul class="match-event-list">
              ${substitutions.map(event => `
                <li>
                  <span class="match-event-minute">
                    ${escapeHtml(event.minuteLabel ?? "-")}
                  </span>
                  <span>
                    <strong>Entrou:</strong>
                    ${escapeHtml(event.playerInName || "Não identificado")}
                    <br>
                    <strong>Saiu:</strong>
                    ${escapeHtml(event.playerOutName || "Não identificado")}
                  </span>
                </li>
              `).join("")}
            </ul>
          `
          : "<p>Sem substituições registadas.</p>";
      }
      const timeline = $("#matchTimeline");

      const eventLabels = {
        goal: "⚽ Golo",
        yellow_card: "🟨 Cartão amarelo",
        red_card: "🟥 Cartão vermelho",
        substitution: "🔄 Substituição",
        start: "▶️ Início da parte",
        end: "⏹️ Fim da parte",
        unknown: "Acontecimento"
      };

      if (timeline) {
        timeline.innerHTML = events.length
          ? `
            <ol class="match-event-list">
              ${events.map(event => {
                const label =
  event.type === "end" && event.period === "first_half"
    ? "⏹️ Fim da 1.ª Parte"
    : event.type === "start" && event.period === "second_half"
      ? "▶️ Início da 2.ª Parte"
      : event.type === "end" && event.period === "second_half"
        ? "⏹️ Apito Final"
        : eventLabels[event.type] || "Acontecimento";

                const description =
                  event.type === "substitution"
                    ? `Entrou: ${event.playerInName || "Não identificado"} · Saiu: ${event.playerOutName || "Não identificado"}`
                    : event.playerName || "";

                return `
                  <li>
                    <span class="match-event-minute">
                      ${escapeHtml(event.minuteLabel ?? "-")}
                    </span>
                    <span>
                      <strong>${escapeHtml(label)}</strong>
                      ${description
                        ? `<br>${escapeHtml(description)}`
                        : ""}
                    </span>
                  </li>
                `;
              }).join("")}
            </ol>
          `
          : "<p>Sem acontecimentos registados.</p>";
      }
      summary.textContent =
        `Ficha carregada: ${players.length} jogadores e ${events.length} acontecimentos.`;

      console.log("MATCH_DETAILS_LOADED", {
        matchId,
        players: players.length,
        events: events.length
      });

    } catch (error) {
      summary.textContent =
        `Erro ao carregar a ficha: ${error.message}`;
    }
  }

  void loadMatchDetails();
})();
