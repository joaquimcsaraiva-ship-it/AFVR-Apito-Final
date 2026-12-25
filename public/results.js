(() => {
  if (location.pathname !== "/results") return;

  const $ = (selector) => document.querySelector(selector);
  const state = { competitions: [], matches: [], uploadRows: [] };

let searchTerm =
  new URLSearchParams(
    window.location.search
  ).get("search");
const resultSearchInput = $("#resultSearch");

if (resultSearchInput) {
  resultSearchInput.value = searchTerm ?? "";
}
const normalizeSearchText = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-PT");
const isNonCompetitiveCompetition = (competitionId) => {
  const competition =
    state.competitions.find(
      item =>
        String(item.id) === String(competitionId)
    );

  const name =
    normalizeSearchText(competition?.name);

  return (
    name.includes("sub-11") ||
    name.includes("sub - 11") ||
    name.includes("sub-10") ||
    name.includes("sub - 10") ||
    name.includes("traquina") ||
    name.includes("petiz")
  );
};
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const renderTeamWithLogo = (teamName) => {
  const safeName = escapeHtml(teamName);
  const logo = window.AFVRClubLogos?.get(teamName);

  if (!logo) {
    return `<span class="team-with-logo">${safeName}</span>`;
  }

  return `
    <span class="team-with-logo">
      <img
        class="team-inline-logo"
        src="${escapeHtml(logo.src)}"
        alt=""
        aria-hidden="true"
      >
      <span>${safeName}</span>
    </span>
  `;
};

  async function api(url, options) {
    const response = await fetch(url, options);
    if (!response.ok) {
      let message = "Não foi possível concluir a operação.";
      try { message = (await response.json()).message || message; } catch { /* resposta sem JSON */ }
      throw new Error(message);
    }
    return response.status === 204 ? null : response.json();
  }

  function showMessage(selector, message, isError = false) {
    const element = $(selector);
    element.textContent = message;
    element.classList.toggle("preview-error", isError);
  }
  async function loadCompetitions(selectedId = "") {
    state.competitions =
      await api("/api/competitions");

    const options =
      '<option value="">Todos os escalões / competições</option>' +
      state.competitions
        .map(
          (item) =>
            `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)} · ${escapeHtml(item.season)}</option>`
        )
        .join("");

    $("#resultCompetition").innerHTML =
      options;

    if (selectedId) {
      $("#resultCompetition").value =
        String(selectedId);
    }
  }
  function formatDate(value) {
    if (!value) return "Data por definir";
    const date = new Date(value);
    if (date.getUTCHours() === 0 && date.getUTCMinutes() === 0) {
      return new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeZone: "UTC" }).format(date);
    }
    return new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeStyle: "short" }).format(date);
  }
function getSourceDisplay(match) {
  if (
    match.conflictDetected ||
    match.verificationStatus === "conflict"
  ) {
    return {
      label: "⚠ Conflito",
      className: "source-conflict"
    };
  }

  const sourceLabels = {
    fpf: "FPF",
    afvr: "AFVR",
    facebook: "Facebook",
    instagram: "Instagram",
    club_site: "Site oficial",
    zerozero: "ZeroZero",
    manual: "Manual"
  };

  const source =
    match.officialSource || match.source;

  const label =
    sourceLabels[source] || "Fonte registada";

  if (match.verificationStatus === "pending") {
    return {
      label: `○ ${label} · Provisório`,
      className: "source-provisional"
    };
  }

  if (
    match.verificationStatus === "official" ||
    source === "fpf" ||
    source === "afvr"
  ) {
    return {
      label: `● ${label} · Oficial`,
      className: "source-official"
    };
  }

  return {
    label: `○ ${label}`,
    className: "source-manual"
  };
}

  function renderMatches() {
    const region = $("#resultsList");

const renderTable = (matches, type = "played") => `
<div class="table-wrap results-${type}-wrap">
<table class="results-${type}-table">
<thead>
<tr>
<th>Data</th>
<th>Jogo</th>
<th>Resultado</th>
<th>Campo</th>
<th>Origem</th>
</tr>
</thead>
<tbody>
${matches.map((match) => `
<tr>
<td>${escapeHtml(formatDate(match.playedAt))}</td>

<td>
<span class="competition-name">${renderTeamWithLogo(match.homeTeam)}</span>
<span class="competition-id">vs.</span>
<span class="competition-name">${renderTeamWithLogo(match.awayTeam)}</span>
</td>

<td>
${
  match.homeScore == null
    ? '<span class="result-tbd">Por jogar</span>'
    : `<span class="result-score">${escapeHtml(match.homeScore)} – ${escapeHtml(match.awayScore)}</span>`
}
${
  match.status === "played" &&
  Number.isSafeInteger(Number(match.id)) &&
  Number(match.id) > 0
    ? `
      <button
        type="button"
        class="button button-quiet match-details-button"
        data-match-id="${escapeHtml(match.id)}"
      >
        Ficha de jogo
      </button>
    `
    : ""
}
${(() => {
  const sourceDisplay =
    getSourceDisplay(match);

  return `
    <div class="result-source-mobile">
      <span class="source-tag ${sourceDisplay.className}">
        ${escapeHtml(sourceDisplay.label)}
      </span>

      ${
        match.sourceUrl &&
        (match.officialSource || match.source) === "manual"
          ? `
            <a
              class="source-link"
              href="${escapeHtml(match.sourceUrl)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver fonte ↗
            </a>
          `
          : ""
      }
    </div>
  `;
})()}
</td>

<td>${escapeHtml(match.venue || "—")}</td>

<td>
${(() => {
  const sourceDisplay =
    getSourceDisplay(match);

return `
  <div class="result-source-desktop">
    <span class="source-tag ${sourceDisplay.className}">
      ${escapeHtml(sourceDisplay.label)}
    </span>

    ${
      match.sourceUrl &&
      (match.officialSource || match.source) === "manual"
        ? `
          <a
            class="source-link"
            href="${escapeHtml(match.sourceUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver fonte ↗
          </a>
        `
        : ""
    }
  </div>
`;

})()}
</td>
</tr>
`).join("")}
</tbody>
</table>
</div>
`;
    
  if (
  !$("#resultCompetition").value &&
  !searchTerm
) {
  region.innerHTML =
    '<div class="empty"><div class="empty-icon">◷</div><h3>Selecione uma competição</h3><p>Escolha uma competição para consultar ou carregar jogos e resultados.</p></div>';

  return;
}
    if (!state.matches.length) {
      region.innerHTML = '<div class="empty"><div class="empty-icon">◷</div><h3>Sem jogos registados</h3><p>Sincronize os jogos da FPF, registe um jogo ou importe um ficheiro CSV.</p></div>';
      return;
    }
const now = new Date();

const normalizedSearchTerm =
  normalizeSearchText(searchTerm);

const filteredMatches =
  searchTerm
    ? state.matches.filter(match =>
        normalizeSearchText(match.homeTeam)
          .includes(normalizedSearchTerm)
        ||
        normalizeSearchText(match.awayTeam)
          .includes(normalizedSearchTerm)
      )
    : state.matches;

const playedMatches = filteredMatches
  .filter(match =>
    match.playedAt &&
    new Date(match.playedAt) <= now &&
    !(
      isNonCompetitiveCompetition(match.competitionId) &&
      match.homeScore == null &&
      match.awayScore == null
    )
  )
  .sort(
    (a, b) =>
      new Date(b.playedAt) - new Date(a.playedAt)
  )
  .slice(0, searchTerm ? undefined : 10);

const allUpcomingMatches = filteredMatches
  .filter(match =>
    match.playedAt &&
    new Date(match.playedAt) > now
  )
  .sort(
    (a, b) =>
      new Date(a.playedAt) - new Date(b.playedAt)
  );

const upcomingMatches =
  allUpcomingMatches.slice(0, 10);

region.innerHTML = `
<section class="standings-group">
  <h3 class="standings-group-title">
    Últimos Resultados
  </h3>

  ${
    playedMatches.length
      ? renderTable(playedMatches, "played")
      : '<div class="empty">Sem resultados registados.</div>'
  }
</section>

<section class="standings-group">
  <h3 class="standings-group-title">
    Próximos Jogos
  </h3>

  <div id="upcomingMatchesList">
    ${
      upcomingMatches.length
        ? renderTable(upcomingMatches, "upcoming")
        : '<div class="empty">Sem jogos agendados.</div>'
    }
  </div>

  ${
    allUpcomingMatches.length > 10
      ? `
        <div class="results-more">
          <button
  class="button button-quiet"
  id="toggleUpcomingMatches"
  type="button"
>
            Ver todos os próximos jogos (${allUpcomingMatches.length})
          </button>
        </div>
      `
      : ""
  }
</section>

`;
const toggleUpcomingMatches =
  $("#toggleUpcomingMatches");

if (toggleUpcomingMatches) {
  let showingAllUpcoming = false;

  toggleUpcomingMatches.addEventListener(
    "click",
    () => {
      showingAllUpcoming = !showingAllUpcoming;

      $("#upcomingMatchesList").innerHTML =
        renderTable(
  showingAllUpcoming
    ? allUpcomingMatches
    : upcomingMatches,
  "upcoming"
);

      toggleUpcomingMatches.textContent =
        showingAllUpcoming
          ? "Mostrar menos"
          : `Ver todos os próximos jogos (${allUpcomingMatches.length})`;
    }
  );
}
    $("#resultsFooter").textContent = `${state.matches.length} ${state.matches.length === 1 ? "jogo registado" : "jogos registados"}. Resultados FPF são sincronizados pela identificação do jogo.`;
  }

  function renderConflicts(conflicts) {

  const region = $("#conflictsList");

  if (!conflicts.length) {

    region.innerHTML = `
      <div class="empty">
        <div class="empty-icon">✓</div>
        <h3>Sem conflitos</h3>
        <p>
          Não existem discrepâncias entre as fontes de resultados.
        </p>
      </div>
    `;

    $("#conflictsFooter").textContent =
      "Nenhum conflito encontrado.";

    return;
  }

  region.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Jogo</th>
            <th>Origem Oficial</th>
            <th>Estado</th>
            <th>Data</th>
            <th>Ação</th>
          </tr>
        </thead>
        <tbody>
          ${conflicts.map(conflict => `
            <tr class="conflict-row">
              <td>${escapeHtml(conflict.id)}</td>

              <td>
                <span class="competition-name">
                  ${escapeHtml(conflict.home_team)}
                </span>

                <span class="competition-id">
                  vs.
                </span>

                <span class="competition-name">
                  ${escapeHtml(conflict.away_team)}
                </span>
              </td>

              <td>
                ${escapeHtml(conflict.official_source || "—")}
              </td>

              <td>
                <span class="badge badge-inactive">
                  ${escapeHtml(conflict.verification_status || "pendente")}
                </span>
              </td>

              <td>
                ${escapeHtml(formatDate(conflict.played_at))}
              </td>
<td>
  <button
    class="button button-quiet conflict-details-button"
    type="button"
    data-match-id="${escapeHtml(conflict.id)}"
  >
    Ver evidências
  </button>
</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;

  $("#conflictsFooter").textContent =
    `${conflicts.length} conflitos encontrados.`;
}
    const region = $("#standingsList");
async function loadConflictDetails(matchId) {
  const details = $("#conflictDetails");
  const title = $("#conflictDetailsTitle");
  const summary = $("#conflictDetailsSummary");
  const sourcesRegion = $("#conflictSources");

  if (!details || !sourcesRegion) return;

  details.hidden = false;

  title.textContent = "Evidências do conflito";
  summary.textContent = "A carregar fontes...";
  sourcesRegion.innerHTML =
    '<div class="loading">A carregar evidências...</div>';

  try {
    const conflict =
      await api(
        `/api/results/conflicts/${encodeURIComponent(matchId)}`
      );

    title.textContent =
      `${conflict.home_team} vs ${conflict.away_team}`;

    summary.textContent =
      `Fonte aplicada: ${conflict.official_source || "não definida"}. ` +
      `Estado: ${conflict.verification_status || "pendente"}.`;

    const sources =
      Array.isArray(conflict.sources)
        ? conflict.sources
        : [];

    if (!sources.length) {
      sourcesRegion.innerHTML =
        '<div class="empty">Sem evidências registadas para este jogo.</div>';
      return;
    }

    sourcesRegion.innerHTML = `
      <div class="conflict-source-list">
        ${sources.map(source => {
          const score =
            source.homeScore == null ||
            source.awayScore == null
              ? "Sem marcador"
              : `${source.homeScore}–${source.awayScore}`;

          return `
            <div class="conflict-source-item">
              <div>
                <strong>
                  ${escapeHtml(source.source)}
                </strong>

                <span class="competition-id">
                  Prioridade ${escapeHtml(source.sourcePriority)}
                </span>
              </div>

              <div>
                <strong>${escapeHtml(score)}</strong>
              </div>

              <div>
                ${
                  source.verified
                    ? "Fonte verificada"
                    : "Fonte não verificada"
                }
              </div>

              ${
                source.sourceUrl
                  ? `
                    <a
                      class="source-link"
                      href="${escapeHtml(source.sourceUrl)}"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Ver fonte ↗
                    </a>
                  `
                  : ""
              }
            </div>
          `;
        }).join("")}
      </div>
    `;
  } catch (error) {
    summary.textContent =
      "Não foi possível carregar as evidências.";

    sourcesRegion.innerHTML =
      `<div class="error">${escapeHtml(error.message)}</div>`;
  }
}
function formatStandingPoints(row) {
  const numerator = row.pointsNumerator;
  const denominator = row.pointsDenominator;

  if (
    numerator == null ||
    denominator == null ||
    denominator <= 0
  ) {
    return String(row.points);
  }

  if (denominator === 1) {
    return String(numerator);
  }

  return `${numerator}/${denominator}`;
}
function renderStandings(rows) {
  const region = $("#standingsList");

 if (!$("#resultCompetition").value) {
      region.innerHTML = '<div class="empty">Selecione uma competição para consultar a classificação.</div>';
      $("#standingsFooter").textContent = "";
      return;
    }
    if (!rows.length) {
      region.innerHTML = '<div class="empty">Ainda não há resultados suficientes para calcular uma classificação nesta competição.</div>';
      $("#standingsFooter").textContent = "Apenas competições em formato de campeonato apresentam classificação.";
      return;
    }
    
rows = rows.map((row, index) => ({
  ...row,
  position: Number.isInteger(row.position) && row.position > 0
    ? row.position
    : index + 1,
  team: row.teamName
}));

const groups = new Map();

for (const row of rows) {
  const phaseName = row.phaseName || "";
  const groupName = row.groupName || "";

  const key = JSON.stringify([
    phaseName,
    groupName
  ]);

  if (!groups.has(key)) {
    groups.set(key, {
      phaseName,
      groupName,
      rows: []
    });
  }

  groups.get(key).rows.push(row);
}
region.innerHTML = [...groups.values()].map(({ phaseName, groupName, rows: groupRows }) => `<section class="standings-group">
      ${phaseName || groupName
  ? `<h3 class="standings-group-title">${escapeHtml([phaseName, groupName].filter(Boolean).join(" - "))}</h3>`
  : ""}
      <div class="table-wrap standings-table-wrap"><table class="standings-table"><thead><tr><th>#</th><th>Equipa</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GM</th><th>GS</th><th>DG</th><th>Pts</th></tr></thead><tbody>${groupRows.map((row) => `<tr>
      <td>${escapeHtml(row.position)}</td><td><span class="competition-name">${renderTeamWithLogo(row.team)}</span></td>
      <td>${escapeHtml(row.played)}</td><td>${escapeHtml(row.wins)}</td><td>${escapeHtml(row.draws)}</td><td>${escapeHtml(row.losses)}</td>
      <td>${escapeHtml(row.goalsFor)}</td><td>${escapeHtml(row.goalsAgainst)}</td><td>${escapeHtml(row.goalDifference)}</td><td><strong>${escapeHtml(formatStandingPoints(row))}</strong></td>
    </tr>`).join("")}</tbody></table></div>
<button class="standings-toggle" type="button">Ver classificação completa →</button>
</section>`).join("");
region.querySelectorAll(".standings-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const section = button.closest(".standings-group");
    const wrapper = section?.querySelector(".standings-table-wrap");

    if (!wrapper) return;

    const expanded = wrapper.classList.toggle("show-full");

    button.textContent = expanded
      ? "← Ver classificação resumida"
      : "Ver classificação completa →";
  });
});
    $("#standingsFooter").textContent = `Classificação provisória. Pontuação calculada com 3 pontos por vitória e 1 por empate, a partir dos jogos registados${groups.size > 1 ? "; classificação separada por zona/grupo" : ""}. Em caso de igualdade pontual, a ordenação apresentada pode não refletir os critérios oficiais de desempate aplicáveis no final da fase.`;
  }

  async function loadConflicts() {

  const region = $("#conflictsList");
const details = $("#conflictDetails");

if (details) {
  details.hidden = true;
}

  if (!region) {
    return;
  }

  region.innerHTML =
    '<div class="loading">A carregar conflitos...</div>';

  try {
    const conflicts =
      await api("/api/results/conflicts");

    renderConflicts(conflicts);

  } catch (error) {

    region.innerHTML =
      `<div class="error">${escapeHtml(error.message)}</div>`;
  }
}

function updateManualMatchSelector(matches) {
  const select = $("#manualMatchSelect");
const externalSelect = $("#externalMatchSelect");
  const details = $("#manualMatchDetails");

  if (!select || !details) return;

  const orderedMatches = [...matches]
    .filter(match => match.playedAt)
    .sort(
      (a, b) =>
        new Date(b.playedAt) -
        new Date(a.playedAt)
    );

 const matchOptions = `
    <option value="">
      Selecione um jogo
    </option>
    ${
      orderedMatches
        .map(match => {
          const date =
            new Date(match.playedAt)
              .toLocaleString("pt-PT", {
                dateStyle: "short",
                timeStyle: "short"
              });

          const context = [
            match.phaseName,
            match.groupName
          ]
            .filter(Boolean)
            .join(" · ");

          return `
            <option value="${escapeHtml(match.id)}">
              ${escapeHtml(date)} ·
              ${escapeHtml(match.homeTeam)}
              vs.
              ${escapeHtml(match.awayTeam)}
              ${
                context
                  ? ` · ${escapeHtml(context)}`
                  : ""
              }
            </option>
          `;
        })
        .join("")
    }
  `;
select.innerHTML = matchOptions;

if (externalSelect) {
  externalSelect.innerHTML = matchOptions;
}
  details.hidden = true;
}
  async function loadMatches() {

  const competitionId =
    $("#resultCompetition").value;

  if (searchTerm) {
    $("#resultsList").innerHTML =
      '<div class="loading">A pesquisar jogos...</div>';

    try {
      const searchMatches =
        await api(
          `/api/results/search?q=${encodeURIComponent(searchTerm)}`
        );

      const matches = competitionId
        ? searchMatches.filter(
            (match) =>
              String(match.competitionId) ===
              String(competitionId)
          )
        : searchMatches;

      state.matches = matches;

      updateManualMatchSelector(matches);

      renderMatches();

      if (competitionId) {
        $("#standingsList").innerHTML =
          '<div class="loading">A calcular classificação...</div>';

        const standings =
          await api(
            `/api/standings/${encodeURIComponent(competitionId)}`
          );

        renderStandings(standings);
      } else {
        renderStandings([]);
      }

      $("#resultsFooter").textContent =
        competitionId
          ? `🔍 Pesquisa ativa: ${searchTerm} · competição selecionada`
          : `🔍 Pesquisa ativa: ${searchTerm} · todos os escalões`;

      return;
    } catch (error) {
      $("#resultsList").innerHTML =
        `<div class="error">${escapeHtml(error.message)}</div>`;

      $("#standingsList").innerHTML =
        `<div class="error">${escapeHtml(error.message)}</div>`;

      return;
    }
  }

if (!competitionId && !searchTerm) {
  state.matches = [];
  updateManualMatchSelector([]);
  renderMatches();
  renderStandings([]);
  return;
}

  $("#resultsList").innerHTML =
    '<div class="loading">A carregar jogos…</div>';

  $("#standingsList").innerHTML =
    '<div class="loading">A calcular classificação…</div>';

  try {

    const [matches, standings] =
  await Promise.all([
    api(`/api/results?competitionId=${encodeURIComponent(competitionId)}`),
    api(`/api/standings/${encodeURIComponent(competitionId)}`)
  ]);

    state.matches = matches;

    updateManualMatchSelector(matches);

    renderMatches();
    renderStandings(standings);

  } catch (error) {

    $("#resultsList").innerHTML =
      `<div class="error">${escapeHtml(error.message)}</div>`;

    $("#standingsList").innerHTML =
      `<div class="error">${escapeHtml(error.message)}</div>`;
  }
}
$("#manualMatchSelect")?.addEventListener(
  "change",
  () => {
    const selectedId =
      $("#manualMatchSelect").value;

    const details =
      $("#manualMatchDetails");
    const existingResult =
      $("#manualExistingResult");

    const match =
      state.matches.find(
        item =>
          String(item.id) ===
          String(selectedId)
      );

    if (!match) {
      details.hidden = true;

      $("#homeTeam").value = "";
      $("#awayTeam").value = "";
      $("#matchDate").value = "";
      $("#matchVenue").value = "";
      $("#homeScore").value = "";
      $("#awayScore").value = "";

      existingResult.hidden = true;

      return;
    }

    $("#homeTeam").value =
      match.homeTeam ?? "";

    $("#awayTeam").value =
      match.awayTeam ?? "";

    if (match.playedAt) {
      const date =
        new Date(match.playedAt);

      const localDate =
        new Date(
          date.getTime() -
          date.getTimezoneOffset() * 60000
        );

      $("#matchDate").value =
        localDate
          .toISOString()
          .slice(0, 16);
    } else {
      $("#matchDate").value = "";
    }

    $("#matchVenue").value =
      match.venue ?? "";

$("#homeScore").value =
  match.homeScore ?? "";

$("#awayScore").value =
  match.awayScore ?? "";

const hasExistingScore =
  match.homeScore != null &&
  match.awayScore != null;

if (hasExistingScore) {
  const sourceLabel =
    match.source === "fpf"
      ? "FPF"
      : match.source === "manual"
        ? "Manual"
        : String(match.source || "registada");

  $("#manualExistingResultTitle").textContent =
    `Resultado atual: ${match.homeScore}–${match.awayScore}`;

  $("#manualExistingResultText").textContent =
    `Origem: ${sourceLabel}. Se alterar o marcador e guardar, a alteração será registada como resultado manual e será sujeita à reconciliação das fontes.`;

  existingResult.hidden = false;
} else {
  existingResult.hidden = true;
}

details.hidden = false;
  }
);
$("#resultsList").addEventListener("click", (event) => {
  const button = event.target.closest(".match-details-button");

  if (!button) return;

  const matchId = Number(button.dataset.matchId);

  if (!Number.isSafeInteger(matchId) || matchId <= 0) {
    return;
  }

  window.location.href = `/match?id=${encodeURIComponent(matchId)}`;
});

let resultSearchTimer;

$("#resultSearch")?.addEventListener("input", (event) => {
  clearTimeout(resultSearchTimer);

  resultSearchTimer = setTimeout(() => {
    searchTerm = event.target.value.trim();

    const url = new URL(window.location.href);

    if (searchTerm) {
      url.searchParams.set("search", searchTerm);
    } else {
      url.searchParams.delete("search");
    }

    window.history.replaceState({}, "", url);
    void loadMatches();
  }, 350);
});
  $("#resultCompetition").addEventListener("change", loadMatches);
  $("#refreshResults")
  .addEventListener(
    "click",
    loadMatches
  );

$("#refreshResults")
  .addEventListener(
    "click",
    loadMatches
  );

$("#refreshConflicts")
  ?.addEventListener(
    "click",
    loadConflicts
  );
$("#conflictsList")
  ?.addEventListener(
    "click",
    async (event) => {
      const button =
        event.target.closest(
          ".conflict-details-button"
        );

      if (!button) return;

      const matchId =
        Number(button.dataset.matchId);

      if (
        !Number.isInteger(matchId) ||
        matchId <= 0
      ) {
        return;
      }

      await loadConflictDetails(matchId);
    }
  );

$("#closeConflictDetails")
  ?.addEventListener(
    "click",
    () => {
      const details =
        $("#conflictDetails");

      if (details) {
        details.hidden = true;
      }
    }
  );

async function loadFpfSyncHistory() {
  const region = $("#fpfSyncHistory");
  const footer = $("#fpfSyncHistoryFooter");

  if (!region || !footer) {
    return;
  }

  region.innerHTML =
    '<div class="loading">A carregar histórico...</div>';

  footer.textContent = "";

  try {
    const history =
      await api("/api/results/fpf/sync-history");

    if (!history.length) {
      region.innerHTML = `
        <div class="empty">
          Ainda não existem execuções registadas.
        </div>
      `;

      footer.textContent =
        "Nenhuma execução registada.";

      return;
    }

    const statusLabels = {
      running: "Em curso",
      completed: "Concluída",
      failed: "Falhou",
      skipped: "Ignorada",
      blocked: "Bloqueada"
    };

    region.innerHTML = `
      <div class="preview-table">
        <table>
          <thead>
            <tr>
              <th>Estado</th>
              <th>Início</th>
              <th>Competições</th>
              <th>Jogos</th>
              <th>Falhas</th>
              <th>Mensagem</th>
            </tr>
          </thead>

          <tbody>
            ${history.map(run => {
              const startedAt =
                new Date(run.startedAt);

              const startedText =
                Number.isNaN(startedAt.getTime())
                  ? "—"
                  : startedAt.toLocaleString("pt-PT");
              const statusLabel =
                run.status === "completed" &&
                (run.failed ?? 0) > 0
                  ? "Concluída com falhas"
                  : statusLabels[run.status] ||
                    run.status;

              return `
                <tr>
                  <td>
                    ${escapeHtml(statusLabel)}
                  </td>

                  <td>${escapeHtml(startedText)}</td>

                  <td>
                    ${escapeHtml(
                      run.competitionsSynced ?? 0
                    )}
                  </td>

                  <td>
                    ${escapeHtml(
                      run.matchesSaved ?? 0
                    )}
                  </td>

                  <td>
                    ${escapeHtml(
                      run.failed ?? 0
                    )}
                  </td>

                  <td>
                    ${escapeHtml(
                      run.message || "—"
                    )}
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;

    footer.textContent =
      `${history.length} ${
        history.length === 1
          ? "execução apresentada"
          : "execuções apresentadas"
      }.`;
  } catch (error) {
    region.innerHTML = `
      <div class="error">
        ${escapeHtml(error.message)}
      </div>
    `;

    footer.textContent =
      "Não foi possível consultar o histórico.";
  }
}
$("#refreshFpfSyncHistory")
  ?.addEventListener(
    "click",
    loadFpfSyncHistory
  );

void loadFpfSyncHistory();
  $("#syncAllFpf").addEventListener("click", async () => {
    const button = $("#syncAllFpf");
    button.disabled = true;
    button.textContent = "A preparar sincronização…";
    showMessage("#fpfBulkMessage", "A iniciar a sincronização de todas as competições da época. Pode demorar alguns minutos.");
    try {
      await api("/api/results/fpf/sync-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          associationId: Number($("#fpfAssociation").value),
          seasonId: Number($("#fpfSeason").value)
        })
      });
      const poll = async () => {
        try {
          const status = await api("/api/results/fpf/sync-all/status");
          showMessage("#fpfBulkMessage", `Sincronização: ${status.completed}/${status.total} competições; ${status.matchesSaved} jogos guardados; ${status.failed} falhas.${status.currentCompetition ? ` A processar: ${status.currentCompetition}.` : ""}`);
          if (status.state === "running") { setTimeout(poll, 4000); return; }
          button.disabled = false;
          button.textContent = "Sincronizar todas da época";
          await loadCompetitions($("#resultCompetition").value);
          await loadMatches();
          await loadFpfSyncHistory();
          if (status.errors?.length) {
            showMessage("#fpfBulkMessage", `Concluída com ${status.competitionsSynced} competições sincronizadas, ${status.matchesSaved} jogos guardados e ${status.failed} falhas. Consulte a mensagem da FPF se uma prova não foi importada.`, status.failed > 0);
          }
        } catch (error) {
          button.disabled = false;
          button.textContent = "Sincronizar todas da época";
          showMessage("#fpfBulkMessage", error.message, true);
        }
      };
      void poll();
    } catch (error) {
      button.disabled = false;
      button.textContent = "Sincronizar todas da época";
      showMessage("#fpfBulkMessage", error.message, true);
    }
  });

  $("#findFpfCompetitions").addEventListener("click", async () => {
    const associationId = Number($("#fpfAssociation").value);
    const seasonId = Number($("#fpfSeason").value);
    const button = $("#findFpfCompetitions");
    button.disabled = true;
    button.textContent = "A consultar FPF…";
    showMessage("#fpfMessage", "A obter o catálogo de competições da FPF…");
    try {
      const competitions = await api(`/api/results/fpf/competitions?associationId=${associationId}&seasonId=${seasonId}`);
      $("#fpfCompetition").innerHTML = '<option value="">Selecione uma competição</option>' + competitions
        .map((item) => `<option value="${escapeHtml(item.fpfCompetitionId)}" data-season="${escapeHtml(item.season)}" data-sport="${escapeHtml(item.sport)}">${escapeHtml(item.name)}</option>`)
        .join("");
      $("#fpfCompetitionControls").hidden = false;
      showMessage("#fpfMessage", `${competitions.length} competições encontradas. Selecione uma para sincronizar os jogos.`);
    } catch (error) {
      $("#fpfCompetitionControls").hidden = true;
      showMessage("#fpfMessage", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = "Carregar competições";
    }
  });

  $("#syncFpf").addEventListener("click", async () => {
    const fpfCompetitionId = Number($("#fpfCompetition").value);
    if (!fpfCompetitionId) { showMessage("#fpfMessage", "Selecione uma competição da FPF.", true); return; }
    const button = $("#syncFpf");
    button.disabled = true;
    button.textContent = "A sincronizar…";
    showMessage("#fpfMessage", "A obter e guardar os jogos desta competição…");
    try {
      const result = await api("/api/results/fpf/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          associationId: Number($("#fpfAssociation").value),
          seasonId: Number($("#fpfSeason").value),
          fpfCompetitionId
        })
      });
      await loadCompetitions(result.localCompetitionId);
      await loadMatches();
      const skippedText = result.skipped ? ` ${result.skipped} jogos ficaram por interpretar e não foram importados.` : "";
      showMessage("#fpfMessage", `${result.saved} jogos sincronizados: ${result.competitionName} (${result.season}).${skippedText}`);
    } catch (error) {
      showMessage("#fpfMessage", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = "Sincronizar jogos";
    }
  });

  $("#manualMatchForm").addEventListener("submit", async (event) => {
    event.preventDefault();
const homeTeam = $("#homeTeam").value.trim();
const awayTeam = $("#awayTeam").value.trim();

if (
  homeTeam &&
  awayTeam &&
  homeTeam.toLowerCase() === awayTeam.toLowerCase()
) {
  showMessage(
    "#manualMessage",
    "A equipa da casa e visitante não podem ser iguais.",
    true
  );
  return;
}
    const competitionId = Number($("#resultCompetition").value);
    if (!competitionId) { showMessage("#manualMessage", "Selecione primeiro uma competição.", true); return; }
    const homeScoreValue = $("#homeScore").value.trim();
    const awayScoreValue = $("#awayScore").value.trim();
    if ((homeScoreValue === "") !== (awayScoreValue === "")) {
      showMessage("#manualMessage", "Preencha os dois resultados ou deixe ambos vazios.", true);
      return;
    }
const selectedMatchId =
  $("#manualMatchSelect").value;

const selectedMatch =
  state.matches.find(
    item =>
      String(item.id) ===
      String(selectedMatchId)
  );

if (!selectedMatch) {
  showMessage(
    "#manualMessage",
    "Selecione um jogo válido.",
    true
  );
  return;
}

const newHomeScore =
  homeScoreValue === ""
    ? null
    : Number(homeScoreValue);

const newAwayScore =
  awayScoreValue === ""
    ? null
    : Number(awayScoreValue);

const hadExistingScore =
  selectedMatch.homeScore != null &&
  selectedMatch.awayScore != null;

const scoreChanged =
  hadExistingScore &&
  (
    Number(selectedMatch.homeScore) !== newHomeScore ||
    Number(selectedMatch.awayScore) !== newAwayScore
  );

if (scoreChanged) {
  const confirmed = window.confirm(
    `Este jogo já tem o resultado ` +
    `${selectedMatch.homeScore}–${selectedMatch.awayScore}. ` +
    `Pretende substituir por ${newHomeScore}–${newAwayScore}? ` +
    `A alteração será registada manualmente e reconciliada com as fontes existentes.`
  );

  if (!confirmed) {
    return;
  }
}
    const match = {
      homeTeam: $("#homeTeam").value.trim(),
      awayTeam: $("#awayTeam").value.trim(),
      playedAt: $("#matchDate").value ? new Date($("#matchDate").value).toISOString() : null,
      venue: $("#matchVenue").value.trim() || null,
      homeScore: newHomeScore,
      awayScore: newAwayScore
    };
    try {
      await api("/api/results/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competitionId, match })
      });

      await loadMatches();

      $("#manualMatchForm").reset();
      $("#manualMatchDetails").hidden = true;
      $("#manualExistingResult").hidden = true;

      showMessage(
        "#manualMessage",
        "Resultado guardado com sucesso."
      );
    } catch (error) {
      showMessage(
        "#manualMessage",
        error.message,
        true
      );
    }
  });
$("#externalSourceForm")?.addEventListener(
  "submit",
  async (event) => {
    event.preventDefault();

    const matchId =
      Number($("#externalMatchSelect").value);

    const source =
      $("#externalSourceType").value;

    const sourceUrl =
      $("#externalSourceUrl").value.trim();

    const homeScore =
      Number($("#externalHomeScore").value);

    const awayScore =
      Number($("#externalAwayScore").value);

    const verified =
      $("#externalSourceVerified").checked;

    if (!Number.isInteger(matchId) || matchId <= 0) {
      showMessage(
        "#externalSourceMessage",
        "Selecione um jogo válido.",
        true
      );
      return;
    }

    if (!source) {
      showMessage(
        "#externalSourceMessage",
        "Selecione a fonte do resultado.",
        true
      );
      return;
    }

    if (!sourceUrl) {
      showMessage(
        "#externalSourceMessage",
        "Indique o URL da publicação.",
        true
      );
      return;
    }

    if (
      !Number.isInteger(homeScore) ||
      homeScore < 0 ||
      !Number.isInteger(awayScore) ||
      awayScore < 0
    ) {
      showMessage(
        "#externalSourceMessage",
        "Indique um marcador válido.",
        true
      );
      return;
    }

    if (verified) {
      const confirmed = window.confirm(
        "Confirmou que esta publicação pertence à fonte indicada? " +
        "O resultado poderá ser aplicado provisoriamente e afetar a classificação."
      );

      if (!confirmed) {
        return;
      }
    }

    try {
      await api("/api/results/external-source", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          matchId,
          source,
          sourceUrl,
          homeScore,
          awayScore,
          verified
        })
      });

      await loadMatches();

      $("#externalSourceForm").reset();

      showMessage(
        "#externalSourceMessage",
        verified
          ? "Fonte guardada e resultado provisório aplicado."
          : "Fonte guardada como evidência, sem alterar o resultado."
      );
    } catch (error) {
      showMessage(
        "#externalSourceMessage",
        error.message,
        true
      );
    }
  }
);

  function parseCsv(text) {
    text = text.replace(/^\uFEFF/, "");
    const firstLine = text.split(/\r?\n/, 1)[0] || "";
    const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ";" : ",";
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = !quoted;
      else if (char === delimiter && !quoted) { row.push(cell.trim()); cell = ""; }
      else if ((char === "\n" || char === "\r") && !quoted) {
        if (char === "\r" && text[i + 1] === "\n") i += 1;
        row.push(cell.trim());
        if (row.some((value) => value !== "")) rows.push(row);
        row = []; cell = "";
      } else cell += char;
    }
    row.push(cell.trim());
    if (row.some((value) => value !== "")) rows.push(row);
    if (rows.length < 2) throw new Error("O CSV tem de conter uma linha de cabeçalho e pelo menos um jogo.");

    const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    const headers = rows[0].map(normalize);
    const indexFor = (...aliases) => headers.findIndex((header) => aliases.includes(header));
    const columns = {
      home: indexFor("equipacasa", "casa", "hometeam", "home"),
      away: indexFor("equipavisitante", "visitante", "awayteam", "away"),
      date: indexFor("data", "date", "playedat"),
      homeScore: indexFor("goloscasa", "resultadocasa", "homescore"),
      awayScore: indexFor("golosvisitante", "resultadovisitante", "awayscore"),
      venue: indexFor("local", "campo", "venue", "stadium")
    };
    if (columns.home < 0 || columns.away < 0 || columns.homeScore < 0 || columns.awayScore < 0) {
      throw new Error("Cabeçalho inválido. Use equipa_casa, equipa_visitante, golos_casa e golos_visitante.");
    }
    const dateValue = (value, rowNumber) => {
      if (!value) return null;
      let date;
      const portuguese = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (portuguese) date = new Date(Date.UTC(Number(portuguese[3]), Number(portuguese[2]) - 1, Number(portuguese[1]), 12));
      else if (/^\d{4}-\d{2}-\d{2}$/.test(value)) date = new Date(`${value}T12:00:00.000Z`);
      else date = new Date(value);
      if (Number.isNaN(date.getTime())) throw new Error(`Data inválida na linha ${rowNumber}.`);
      return date.toISOString();
    };
    const scoreValue = (value, rowNumber) => {
      if (value === "") return null;
      const score = Number(value);
      if (!Number.isInteger(score) || score < 0) throw new Error(`Resultado inválido na linha ${rowNumber}.`);
      return score;
    };
    return rows.slice(1).map((values, index) => {
      const rowNumber = index + 2;
      const homeTeam = values[columns.home] || "";
      const awayTeam = values[columns.away] || "";
      if (!homeTeam || !awayTeam) throw new Error(`Falta uma equipa na linha ${rowNumber}.`);
      const homeScore = scoreValue(values[columns.homeScore] || "", rowNumber);
      const awayScore = scoreValue(values[columns.awayScore] || "", rowNumber);
      if ((homeScore == null) !== (awayScore == null)) throw new Error(`Preencha os dois golos ou deixe ambos vazios na linha ${rowNumber}.`);
      return {
        homeTeam,
        awayTeam,
        playedAt: columns.date < 0 ? null : dateValue(values[columns.date] || "", rowNumber),
        venue: columns.venue < 0 ? null : (values[columns.venue] || null),
        homeScore,
        awayScore
      };
    });
  }

  function renderPreview() {
    const region = $("#csvPreview");
    const rows = state.uploadRows;
    region.innerHTML = `<div class="preview-table"><table><thead><tr><th>Jogo</th><th>Resultado</th><th>Data</th></tr></thead><tbody>${rows.slice(0, 8).map((match) => `<tr><td>${escapeHtml(match.homeTeam)} – ${escapeHtml(match.awayTeam)}</td><td>${match.homeScore == null ? "Por jogar" : `${match.homeScore} – ${match.awayScore}`}</td><td>${escapeHtml(match.playedAt ? formatDate(match.playedAt) : "—")}</td></tr>`).join("")}</tbody></table></div>
      <div class="preview-actions"><span class="panel-help">${rows.length} jogos prontos para importar${rows.length > 8 ? " (primeiros 8 na pré-visualização)" : ""}.</span><button class="button button-primary" id="importCsvRows" type="button">Importar ${rows.length} jogos</button></div>`;
    $("#importCsvRows").addEventListener("click", importCsvRows);
  }

  $("#csvFile").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    state.uploadRows = [];
    $("#csvPreview").innerHTML = "";
    if (!file) return;
    try {
      state.uploadRows = parseCsv(await file.text());
      renderPreview();
    } catch (error) {
      $("#csvPreview").innerHTML = `<p class="result-message preview-error">${escapeHtml(error.message)}</p>`;
    }
  });

  async function importCsvRows() {
    const competitionId = Number($("#resultCompetition").value);
    if (!competitionId) { $("#csvPreview").insertAdjacentHTML("afterbegin", '<p class="result-message preview-error">Selecione uma competição antes de importar.</p>'); return; }
    const button = $("#importCsvRows");
    button.disabled = true;
    button.textContent = "A importar…";
    try {
      const result = await api("/api/results/upload", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competitionId, matches: state.uploadRows })
      });
      state.uploadRows = [];
      $("#csvFile").value = "";
      $("#csvPreview").innerHTML = `<p class="result-message">${result.saved} jogos importados com sucesso.</p>`;
      await loadMatches();
    } catch (error) {
      button.disabled = false;
      button.textContent = `Importar ${state.uploadRows.length} jogos`;
      $("#csvPreview").insertAdjacentHTML("afterbegin", `<p class="result-message preview-error">${escapeHtml(error.message)}</p>`);
    }
  }

  $("#downloadCsvTemplate").addEventListener("click", () => {
    const csv = "data,equipa_casa,equipa_visitante,golos_casa,golos_visitante,local\n";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    link.download = "modelo-resultados-afvr.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  });

  loadCompetitions()
  .then(() => {

    if (searchTerm) {
      return loadMatches();
    }

    renderMatches();

  })
  .catch((error) => {

    $("#resultsList").innerHTML =
      `<div class="error">${escapeHtml(error.message)}</div>`;

  });
loadConflicts();

})();
document
  .getElementById("themeToggle")
  ?.addEventListener("click", () => {
    document.body.classList.toggle("dark");
  });
