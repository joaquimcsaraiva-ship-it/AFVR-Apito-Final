(async () => {
  const params =
    new URLSearchParams(window.location.search);

  const teamName =
    params.get("name")?.trim();

  const normalizeTeamName = name =>
    String(name || "")
      .trim()
      .toLocaleLowerCase("pt-PT");

  const isSameTeam = (nameA, nameB) =>
    normalizeTeamName(nameA) ===
    normalizeTeamName(nameB);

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
const favoriteButton =
  document.getElementById("favoriteTeamButton");
const favoritesStorageKey =
  "afvrFavoriteTeams";

function getFavoriteTeams() {
  try {
    const saved =
      localStorage.getItem(favoritesStorageKey);

    const favorites =
      saved ? JSON.parse(saved) : [];

    return Array.isArray(favorites)
      ? favorites
      : [];
  } catch {
    return [];
  }
}

function isFavoriteTeam(name) {
  return getFavoriteTeams().some(
    favorite =>
      favorite.toLocaleLowerCase("pt-PT") ===
      name.toLocaleLowerCase("pt-PT")
  );
}

function updateFavoriteButton() {
  if (!favoriteButton || !teamName) {
    return;
  }

  const isFavorite =
    isFavoriteTeam(teamName);

  favoriteButton.textContent =
    isFavorite
      ? "★ Nos favoritos"
      : "☆ Adicionar aos favoritos";

  favoriteButton.setAttribute(
    "aria-pressed",
    String(isFavorite)
  );

  favoriteButton.classList.toggle(
    "is-favorite",
    isFavorite
  );
}

function toggleFavoriteTeam() {
  if (!teamName) {
    return;
  }

  const favorites =
    getFavoriteTeams();

  const existingIndex =
    favorites.findIndex(
      favorite =>
        favorite.toLocaleLowerCase("pt-PT") ===
        teamName.toLocaleLowerCase("pt-PT")
    );

  if (existingIndex >= 0) {
    favorites.splice(existingIndex, 1);
  } else {
    favorites.push(teamName);
  }

  localStorage.setItem(
    favoritesStorageKey,
    JSON.stringify(favorites)
  );

  updateFavoriteButton();
}

favoriteButton?.addEventListener(
  "click",
  toggleFavoriteTeam
);

updateFavoriteButton();

  const teamNameElement =
    document.getElementById("teamName");

  const teamSummary =
    document.getElementById("teamSummary");

const teamContext =
  document.getElementById("teamContext");

  const teamStats =
    document.getElementById("teamStats");
const teamHomeAway =
  document.getElementById("teamHomeAway");

const teamForm =
  document.getElementById("teamForm");

  const recentResults =
    document.getElementById("recentResults");

const teamCompetitions =
  document.getElementById("teamCompetitions");
const teamPlayers =
  document.getElementById("teamPlayers");

const teamStandings =
  document.getElementById("teamStandings");

const teamRegionalNews =
  document.getElementById("teamRegionalNews");

  const upcomingMatches =
    document.getElementById("upcomingMatches");

  if (!teamName) {
    teamNameElement.textContent =
      "Equipa não encontrada";

    teamSummary.textContent =
      "Indique uma equipa para consultar.";

    return;
  }

  teamNameElement.textContent = teamName;
const clubLogo =
  window.AFVRClubLogos?.get(teamName);

if (clubLogo) {
  const logoElement =
    document.createElement("img");

  logoElement.src = clubLogo.src;
  logoElement.alt = `Símbolo ${clubLogo.name}`;
  logoElement.className = "team-club-logo";

  teamNameElement.prepend(logoElement);
}
async function loadTeamPlayers() {
  if (!teamPlayers) return;

  const searchInput =
    document.getElementById("teamPlayerSearch");

  const sortSelect =
    document.getElementById("teamPlayerSort");

const competitionSelect =
  document.getElementById("teamPlayerCompetition");

  const filterStatus =
    document.getElementById("teamPlayerFilterStatus");

  let allPlayers = [];

  const normalize = value =>
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-PT")
      .trim();

function renderPlayers() {
  const search = normalize(searchInput?.value);
  const sort = sortSelect?.value || "name";
  const competitionId = competitionSelect?.value || "";

  const filtered = allPlayers.filter(player => {
    const matchesName =
      normalize(player.displayName).includes(search);

    const matchesCompetition =
      !competitionId ||
      (Array.isArray(player.competitions) &&
        player.competitions.some(
          competition =>
            String(competition.competitionId) === competitionId
        ));

    return matchesName && matchesCompetition;
  });
    filtered.sort((a, b) => {
      if (sort === "appearances") {
        return Number(b.appearances) -
          Number(a.appearances);
      }

      if (sort === "number") {
        const numberA = a.shirtNumber == null
          ? Infinity
          : Number(a.shirtNumber);

        const numberB = b.shirtNumber == null
          ? Infinity
          : Number(b.shirtNumber);

        return numberA - numberB;
      }

      return String(a.displayName).localeCompare(
        String(b.displayName),
        "pt-PT"
      );
    });

    teamPlayers.replaceChildren();

    if (filterStatus) {
      filterStatus.textContent =
        `${filtered.length} de ${allPlayers.length} jogadores`;
    }

    if (filtered.length === 0) {
      teamPlayers.textContent = allPlayers.length === 0
        ? "Ainda não existem jogadores com participações registadas."
        : "Nenhum jogador corresponde à pesquisa.";
      return;
    }

    for (const player of filtered) {
      const id = Number(player.fpfPlayerId);

      if (!Number.isSafeInteger(id) || id <= 0) {
        continue;
      }

      const card = document.createElement("a");
      card.className = "team-player-card";
      card.href = `/player.html?id=${id}`;

      const avatar = document.createElement("span");
      avatar.className = "team-player-avatar";
      avatar.textContent = "👤";
      avatar.setAttribute("aria-hidden", "true");

      const info = document.createElement("div");
      info.className = "team-player-info";

      const name = document.createElement("strong");
      name.textContent = player.displayName;

const selectedCompetition = competitionSelect?.value || "";

const competitionStats = selectedCompetition
  ? player.competitions?.find(
      competition =>
        String(competition.competitionId) === selectedCompetition
    )
  : null;

const stats = competitionStats || player;

const details = document.createElement("span");

details.textContent =
  `Camisola ${player.shirtNumber ?? "-"} · ` +
  `${stats.appearances ?? 0} jogos · ` +
  `${stats.starts ?? 0} titularidades · ` +
  `${stats.substitutes ?? 0} como suplente`;


      info.append(name, details);
      card.append(avatar, info);
      teamPlayers.appendChild(card);
    }
  }

  searchInput?.addEventListener("input", renderPlayers);
  sortSelect?.addEventListener("change", renderPlayers);
competitionSelect?.addEventListener(
  "change",
  renderPlayers
);

  try {
    const response = await fetch(
      `/api/players/by-team?name=${encodeURIComponent(teamName)}`
    );

    if (!response.ok) {
      throw new Error("Erro ao carregar jogadores.");
    }

    const data = await response.json();

    allPlayers = Array.isArray(data.players)
      ? data.players.filter(player =>
          Number.isSafeInteger(Number(player.fpfPlayerId)) &&
          Number(player.fpfPlayerId) > 0
        )
      : [];
// Preencher o filtro com as competições disponíveis
if (competitionSelect) {
  const competitionsMap = new Map();

  for (const player of allPlayers) {
    if (!Array.isArray(player.competitions)) continue;

    for (const competition of player.competitions) {
      const id = Number(competition.competitionId);

      if (!Number.isSafeInteger(id) || id <= 0) continue;

      if (!competitionsMap.has(id)) {
        competitionsMap.set(
          id,
          String(competition.competitionName)
        );
      }
    }
  }

  const competitions = [...competitionsMap.entries()]
    .sort((a, b) =>
      a[1].localeCompare(b[1], "pt-PT")
    );

  competitionSelect.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "";
  allOption.textContent = "Todas as competições";
  competitionSelect.appendChild(allOption);

  for (const [id, name] of competitions) {
    const option = document.createElement("option");
    option.value = String(id);
    option.textContent = name;
    competitionSelect.appendChild(option);
  }
}
    renderPlayers();

  } catch (error) {
    console.error("TEAM_PLAYERS_ERROR", error);

    teamPlayers.textContent =
      "Não foi possível carregar os jogadores.";

    if (filterStatus) {
      filterStatus.textContent = "";
    }
  }
}
// Carregar jogadores com participações registadas
void loadTeamPlayers();
async function loadTeamNews() {
  if (!teamRegionalNews) return;

  const showMessage = (message) => {
    teamRegionalNews.replaceChildren();

    const paragraph = document.createElement("p");
    paragraph.className = "team-news-empty";
    paragraph.textContent = message;

    teamRegionalNews.appendChild(paragraph);
  };

  try {
    const response = await fetch(
      `/api/club-news?clubName=${encodeURIComponent(teamName)}`
    );

    if (!response.ok) {
      throw new Error("Falha ao carregar notícias");
    }

    const data = await response.json();
    const articles = Array.isArray(data.articles)
      ? data.articles
      : [];
const editorialResponse = await fetch(
  `/api/editorial-news?clubName=${encodeURIComponent(teamName)}`
);

let editorialArticles = [];

if (editorialResponse.ok) {
  const editorialData = await editorialResponse.json();

  editorialArticles = Array.isArray(editorialData.articles)
    ? editorialData.articles
    : [];
}
const regionalArticles = articles
  .filter(article => {
    try {
      const url = new URL(article.articleUrl);
      return ["http:", "https:"].includes(url.protocol);
    } catch {
      return false;
    }
  })
  .map(article => ({
    ...article,
    isEditorial: false
  }));

const ownArticles = editorialArticles.map(article => ({
  ...article,
  articleUrl: `/news/${encodeURIComponent(article.id)}`,
  sourceName: "AFVR Apito Final",
  isEditorial: true
}));

const validArticles = [
  ...ownArticles,
  ...regionalArticles
].sort((a, b) => {
  const dateA = Date.parse(a.publishedAt || "") || 0;
  const dateB = Date.parse(b.publishedAt || "") || 0;

  return dateB - dateA;
});

    teamRegionalNews.replaceChildren();

    if (!validArticles.length) {
      showMessage(
        "Ainda não existem notícias disponíveis para este clube."
      );
      return;
    }

    const list = document.createElement("div");
    list.className = "team-news-list";

    validArticles.forEach((article, index) => {
      const item = document.createElement("article");
      item.className = "team-news-item";
    if (article.isEditorial) {
      item.classList.add("team-news-editorial");
    }
if (article.isEditorial && article.imageUrl) {
  const image = document.createElement("img");

  image.className = "team-news-image";
  image.src = article.imageUrl;
  image.alt = article.imageCaption || article.title || "Notícia";
  image.loading = "lazy";
  image.decoding = "async";

  item.appendChild(image);
}

      if (index > 0) {
        item.hidden = true;
      }

      const link = document.createElement("a");
      link.className = "team-news-link";
link.href = article.articleUrl;

if (!article.isEditorial) {
  link.target = "_blank";
  link.rel = "noopener noreferrer";
}

link.textContent = article.title || "Consultar notícia";

      item.appendChild(link);

      const metadata = [];

      if (article.sourceName) {
        metadata.push(article.sourceName);
      }

      if (article.publishedAt) {
        const date = new Date(article.publishedAt);

        if (!Number.isNaN(date.getTime())) {
          metadata.push(
            date.toLocaleDateString("pt-PT")
          );
        }
      }

      if (metadata.length) {
        const meta = document.createElement("p");
        meta.className = "team-news-meta";
        meta.textContent = metadata.join(" · ");
        item.appendChild(meta);
      }

      if (
  article.summary &&
  article.summary.trim().toLocaleLowerCase("pt-PT") !==
    (article.title || "").trim().toLocaleLowerCase("pt-PT")
) {
        const summary = document.createElement("p");
        summary.className = "team-news-summary";
        summary.textContent = article.summary;
        item.appendChild(summary);
      }

      list.appendChild(item);
    });

    teamRegionalNews.appendChild(list);

    if (validArticles.length > 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-quiet";
      button.textContent = "Ver todas as notícias";
      button.setAttribute("aria-expanded", "false");

      let expanded = false;

      button.addEventListener("click", () => {
        expanded = !expanded;

        list.querySelectorAll(".team-news-item")
          .forEach((item, index) => {
            item.hidden = index > 0 && !expanded;
          });

        button.textContent = expanded
          ? "Mostrar menos"
          : "Ver todas as notícias";

        button.setAttribute(
          "aria-expanded",
          String(expanded)
        );
      });

      teamRegionalNews.appendChild(button);
    }

  } catch (error) {
    console.error("TEAM_NEWS_ERROR", error);

    showMessage(
      "Não foi possível carregar as notícias."
    );
  }
}
  void loadTeamNews();
  teamSummary.textContent = "A carregar jogos...";

  try {
    const response =
      await fetch(
        `/api/results/search?q=${encodeURIComponent(teamName)}`
      );

    if (!response.ok) {
      throw new Error(
        "Não foi possível carregar os jogos."
      );
    }

    const searchMatches = await response.json();

    const matches = searchMatches.filter(match =>
      isSameTeam(match.homeTeam, teamName) ||
      isSameTeam(match.awayTeam, teamName)
    );

const competitionsResponse =
  await fetch("/api/competitions");

if (!competitionsResponse.ok) {
  throw new Error(
    "Não foi possível carregar as competições."
  );
}

const competitions =
  await competitionsResponse.json();
function getAgeGroup(competition) {
  const name =
    String(competition?.name || "")
      .toLocaleLowerCase("pt-PT");

  if (name.includes("petiz")) {
    return "Petizes";
  }

  if (name.includes("traquina")) {
    return "Traquinas";
  }

  if (
    name.includes("sub - 10") ||
    name.includes("sub- 10") ||
    name.includes("sub-10")
  ) {
    return "Sub-10";
  }

  if (
    name.includes("sub - 11") ||
    name.includes("sub- 11") ||
    name.includes("sub-11")
  ) {
    return "Sub-11";
  }

  if (
    name.includes("sub - 12") ||
    name.includes("sub- 12") ||
    name.includes("sub-12")
  ) {
    return "Sub-12";
  }

  if (
    name.includes("sub - 13") ||
    name.includes("sub- 13") ||
    name.includes("sub-13") ||
    name.includes('sub "13"')
  ) {
    return "Sub-13";
  }

  if (
    name.includes("sub - 14") ||
    name.includes("sub- 14") ||
    name.includes("sub-14")
  ) {
    return "Sub-14";
  }

  if (
    name.includes('juniores "a"') ||
    name.includes("juniores a")
  ) {
    return "Juniores A";
  }

  if (
    name.includes('juniores "b"') ||
    name.includes("juniores b")
  ) {
    return "Juniores B";
  }

  if (
    name.includes("sénior") ||
    name.includes("senior") ||
    name.includes("divisão de honra") ||
    name.includes("divisao de honra")
  ) {
    return "Seniores";
  }

  return "Outro";
}

function isNonCompetitiveAgeGroup(ageGroup) {
  return [
    "Sub-11",
    "Sub-10",
    "Traquinas",
    "Petizes"
  ].includes(ageGroup);
}

const competitionIds =
  new Set(
    matches
      .map(match => Number(match.competitionId))
      .filter(Number.isInteger)
  );

const teamCompetitionList =
  competitions.filter(competition =>
    competitionIds.has(Number(competition.id))
  );

const availableAgeGroups = [
  ...new Set(
    teamCompetitionList
      .map(competition => getAgeGroup(competition))
      .filter(ageGroup => ageGroup !== "Outro")
  )
];

const ageGroupOrder = [
  "Seniores",
  "Juniores A",
  "Juniores B",
  "Sub-14",
  "Sub-13",
  "Sub-12",
  "Sub-11",
  "Sub-10",
  "Traquinas",
  "Petizes"
];

availableAgeGroups.sort(
  (a, b) =>
    ageGroupOrder.indexOf(a) -
    ageGroupOrder.indexOf(b)
);

const selectedAgeGroup =
  new URLSearchParams(window.location.search)
    .get("ageGroup") || "";

const filteredTeamCompetitionList =
  selectedAgeGroup
    ? teamCompetitionList.filter(
        competition =>
          getAgeGroup(competition) === selectedAgeGroup
      )
    : teamCompetitionList;

const isNonCompetitiveContext =
  filteredTeamCompetitionList.length > 0 &&
  filteredTeamCompetitionList.every(
    competition =>
      isNonCompetitiveAgeGroup(
        getAgeGroup(competition)
      )
  );

const contextSports = [
  ...new Set(
    filteredTeamCompetitionList
      .map(competition =>
        competition.sport === "futsal"
          ? "Futsal"
          : "Futebol"
      )
  )
];

const contextAgeGroup =
  selectedAgeGroup || "Todos os escalões";

const contextCompetitionCount =
  filteredTeamCompetitionList.length;

teamContext.innerHTML = `
  <div class="team-context-item">
    <strong>${escapeHtml(contextAgeGroup)}</strong>
    <span>Escalão</span>
  </div>

  <div class="team-context-item">
    <strong>
      ${contextSports.join(" · ") || "—"}
    </strong>
    <span>Modalidade</span>
  </div>

  <div class="team-context-item">
    <strong>${contextCompetitionCount}</strong>
    <span>
      ${contextCompetitionCount === 1
        ? "Competição"
        : "Competições"}
    </span>
  </div>
`;

const ageGroupFilter =
  document.createElement("div");

ageGroupFilter.className =
  "team-age-group-filter";

ageGroupFilter.innerHTML = `
  <label for="teamAgeGroup">
    Escalão
  </label>

  <select id="teamAgeGroup">
    <option value="">
      Todos os escalões
    </option>

    ${availableAgeGroups
  .map(ageGroup => `
    <option
      value="${escapeHtml(ageGroup)}"
      ${ageGroup === selectedAgeGroup ? "selected" : ""}
    >
      ${escapeHtml(ageGroup)}
    </option>
  `)
  .join("")}
  </select>
`;

teamSummary.insertAdjacentElement(
  "afterend",
  ageGroupFilter
);

const teamAgeGroup =
  document.getElementById("teamAgeGroup");

teamAgeGroup?.addEventListener(
  "change",
  event => {
    const url =
      new URL(window.location.href);

    const ageGroup =
      event.target.value;

    if (ageGroup) {
  url.searchParams.set(
    "ageGroup",
    ageGroup
  );
}
else {
      url.searchParams.delete(
        "ageGroup"
      );
    }

    window.location.href =
      url.toString();
  }
);
console.log(
  "Escalões disponíveis:",
  availableAgeGroups
);

const standingsByCompetition =
  await Promise.all(
    filteredTeamCompetitionList.map(async competition => {
      try {
        const response =
          await fetch(
            `/api/standings/${encodeURIComponent(competition.id)}`
          );

        if (!response.ok) {
          return {
            competition,
            rows: []
          };
        }

        const rows =
          await response.json();

        return {
          competition,
          rows
        };

      } catch {
        return {
          competition,
          rows: []
        };
      }
    })
  );

const teamGroups = [
  ...new Set(
    standingsByCompetition
      .flatMap(({ rows }) =>
        rows
          .filter(standing =>
            isSameTeam(standing.teamName, teamName)
          )
          .map(standing =>
            String(standing.groupName || "").trim()
          )
          .filter(Boolean)
      )
  )
];

if (teamGroups.length) {
  teamContext.insertAdjacentHTML(
    "beforeend",
    `
      <div class="team-context-item">
        <strong>${escapeHtml(teamGroups.join(" · "))}</strong>
        <span>Série</span>
      </div>
    `
  );
}

const searchedTeam =
  teamName.toLocaleLowerCase("pt-PT");

const teamStandingRows =
  standingsByCompetition.flatMap(
    ({ competition, rows }) => {

      const groups = new Map();

      rows.forEach(standing => {
        const groupKey =
          standing.groupName || "__NO_GROUP__";

        if (!groups.has(groupKey)) {
          groups.set(groupKey, []);
        }

        groups
          .get(groupKey)
          .push(standing);
      });

      return [...groups.values()]
        .flatMap(groupRows =>
          groupRows
            .map((standing, index) => ({
              ...standing,
              position: Number.isInteger(standing.position) && standing.position > 0
                ? standing.position
                : index + 1,
              competition
            }))
            .filter(standing =>
  isSameTeam(
    standing.teamName,
    teamName
  )
)
        );
    }
  );

teamStandings.innerHTML =
  isNonCompetitiveContext
    ? `
        <div class="team-empty">
          <strong>Escalão formativo</strong>
          <p>
            Neste escalão não são apresentados
            resultados nem classificação competitiva.
          </p>
        </div>
      `
    : teamStandingRows.length
      ? teamStandingRows.map(standing => `
        <article class="team-standing-card">

          <div class="team-standing-head">

            <div>
              <strong>
                ${escapeHtml(standing.teamName)}
              </strong>

              <span>
                ${escapeHtml(standing.competition.name)}
              </span>

              ${
                standing.groupName
                  ? `
                      <span>
                        ${escapeHtml(standing.groupName)}
                      </span>
                    `
                  : ""
              }
            </div>

            <div class="team-position">
              ${standing.position}.º
            </div>

          </div>

          <div class="team-standing-stats">

            <div>
              <strong>${standing.points}</strong>
              <span>Pontos</span>
            </div>

            <div>
              <strong>${standing.played}</strong>
              <span>Jogos</span>
            </div>

            <div>
              <strong>${standing.wins}</strong>
              <span>Vitórias</span>
            </div>

            <div>
              <strong>${standing.draws}</strong>
              <span>Empates</span>
            </div>

            <div>
              <strong>${standing.losses}</strong>
              <span>Derrotas</span>
            </div>

            <div>
              <strong>
                ${standing.goalsFor}-${standing.goalsAgainst}
              </strong>
              <span>Golos</span>
            </div>

          </div>

        </article>
      `).join("")
    : `
        <p class="team-empty">
          Não existe classificação disponível
          para esta equipa.
        </p>
      `;
// Classificações compactas com expansão
if (!isNonCompetitiveContext && teamStandingRows.length > 1) {
  const cards = Array.from(
    teamStandings.querySelectorAll(".team-standing-card")
  );

  let showingAll = false;

  cards.slice(1).forEach(card => {
    card.hidden = true;
  });

  const toggleButton = document.createElement("button");

  toggleButton.type = "button";
  toggleButton.className = "button button-quiet";
  toggleButton.textContent = "Ver todas as classificações";
  toggleButton.setAttribute("aria-expanded", "false");

  toggleButton.addEventListener("click", () => {
    showingAll = !showingAll;

    cards.slice(1).forEach(card => {
      card.hidden = !showingAll;
    });

    toggleButton.textContent = showingAll
      ? "Mostrar menos"
      : "Ver todas as classificações";

    toggleButton.setAttribute(
      "aria-expanded",
      String(showingAll)
    );
  });

  teamStandings.appendChild(toggleButton);
}
const getCompetitionGroup = competition => {
  const standing =
    teamStandingRows.find(row =>
      Number(row.competition.id) ===
      Number(competition.id)
    );

  return standing?.groupName || "";
};

const getCompetitionType = competition => {
  const name =
    String(competition.name || "")
      .toLocaleLowerCase("pt-PT");

  if (name.includes("taça")) {
    return "Taça";
  }

  if (
    name.includes("campeonato") ||
    name.includes("divisão") ||
    name.includes("liga")
  ) {
    return "Campeonato";
  }

  return "Competição";
};

teamCompetitions.innerHTML =
  filteredTeamCompetitionList.length
    ? filteredTeamCompetitionList
        .map(competition => {
          const competitionType =
            getCompetitionType(competition);
const competitionMatches =
  matches.filter(match =>
    Number(match.competitionId) ===
    Number(competition.id)
  );
const competitionPlayedMatches =
  competitionMatches.filter(match =>
    match.playedAt &&
    new Date(match.playedAt) <= new Date() &&
    match.homeScore !== null &&
    match.awayScore !== null
  );
let competitionWins = 0;
let competitionDraws = 0;
let competitionLosses = 0;
let competitionGoalsFor = 0;
let competitionGoalsAgainst = 0;

competitionPlayedMatches.forEach(match => {
  const isHome =
    isSameTeam(match.homeTeam, teamName);

  const teamGoals =
    isHome ? match.homeScore : match.awayScore;

  const opponentGoals =
    isHome ? match.awayScore : match.homeScore;

  competitionGoalsFor += teamGoals;
  competitionGoalsAgainst += opponentGoals;

  if (teamGoals > opponentGoals) {
    competitionWins++;
  } else if (teamGoals === opponentGoals) {
    competitionDraws++;
  } else {
    competitionLosses++;
  }
});

const competitionPoints =
  (competitionWins * 3) + competitionDraws;

const competitionMaximumPoints =
  competitionPlayedMatches.length * 3;

const competitionEfficiency =
  competitionMaximumPoints > 0
    ? Math.round(
        (competitionPoints / competitionMaximumPoints) * 100
      )
    : 0;

const competitionGoalDifference =
  competitionGoalsFor - competitionGoalsAgainst;
          const ageGroup =
            getAgeGroup(competition);

          const sport =
            competition.sport === "futsal"
              ? "Futsal"
              : "Futebol";

          const groupName =
            getCompetitionGroup(competition);

          const details = [
            ageGroup !== "Outro"
              ? ageGroup
              : "",
            sport,
            groupName,
            competition.season || ""
          ].filter(Boolean);

          return `
            <article class="team-competition">
              <div class="team-competition-content">
                <span class="team-competition-type">
                  ${competitionType}
                </span>

                <strong>
                  ${escapeHtml(competition.name)}
                </strong>

                <div class="team-competition-meta">
                  ${details
                    .map(detail => `
                      <span>${escapeHtml(detail)}</span>
                    `)
                    .join("")}
                </div>
${
  competitionPlayedMatches.length
    ? `
      <div class="team-competition-stats">
        <span>
          <strong>${competitionPlayedMatches.length}</strong> J
        </span>

        <span>
          <strong>${competitionWins}</strong> V
        </span>

        <span>
          <strong>${competitionDraws}</strong> E
        </span>

        <span>
          <strong>${competitionLosses}</strong> D
        </span>

        <span>
          Golos
          <strong>
            ${competitionGoalsFor}-${competitionGoalsAgainst}
          </strong>
        </span>

        <span>
          DG
          <strong>
            ${competitionGoalDifference > 0 ? "+" : ""}${competitionGoalDifference}
          </strong>
        </span>

        <span>
          <strong>${competitionEfficiency}%</strong>
          aproveitamento
        </span>
      </div>
    `
    : ""
}
              </div>

              <a
                href="/results?competitionId=${encodeURIComponent(competition.id)}"
                class="team-competition-link"
              >
                Ver competição →
              </a>
            </article>
          `;
        })
        .join("")
    : `
        <p class="team-empty">
          Não foram identificadas competições.
        </p>
      `;

    const selectedCompetitionIds =
  new Set(
    filteredTeamCompetitionList
      .map(competition => Number(competition.id))
  );
const filteredMatches =
  selectedAgeGroup
    ? matches.filter(match =>
        selectedCompetitionIds.has(
          Number(match.competitionId)
        )
      )
    : matches;

teamSummary.textContent =
  `${filteredMatches.length} jogos encontrados`;

const now = new Date();

const playedMatches = filteredMatches

      .filter(match =>
        match.playedAt &&
        new Date(match.playedAt) <= now &&
        match.homeScore !== null &&
        match.awayScore !== null
      )
      .sort(
        (a, b) =>
          new Date(b.playedAt) -
          new Date(a.playedAt)
      );

    const upcoming = filteredMatches
      .filter(match =>
        match.playedAt &&
        new Date(match.playedAt) > now
      )
      .sort(
        (a, b) =>
          new Date(a.playedAt) -
          new Date(b.playedAt)
      );

    const lastFive =
      playedMatches.slice(0, 5);

    const nextFive =
  upcoming.slice(0, 1);

    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;
const homeStats = {
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0
};

const awayStats = {
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0
};

    playedMatches.forEach(match => {
            const isHome =
        isSameTeam(
          match.homeTeam,
          teamName
        );

      const teamGoals =
        isHome
          ? match.homeScore
          : match.awayScore;

      const opponentGoals =
        isHome
          ? match.awayScore
          : match.homeScore;

      goalsFor += teamGoals;
      goalsAgainst += opponentGoals;
const venueStats =
  isHome ? homeStats : awayStats;

venueStats.played++;
venueStats.goalsFor += teamGoals;
venueStats.goalsAgainst += opponentGoals;

if (teamGoals > opponentGoals) {
  venueStats.wins++;
} else if (teamGoals === opponentGoals) {
  venueStats.draws++;
} else {
  venueStats.losses++;
}

      if (teamGoals > opponentGoals) {
        wins++;
      } else if (teamGoals === opponentGoals) {
        draws++;
      } else {
        losses++;
      }
    });
const goalDifference =
  goalsFor - goalsAgainst;

const points =
  (wins * 3) + draws;

const maximumPoints =
  playedMatches.length * 3;

const efficiency =
  maximumPoints > 0
    ? Math.round((points / maximumPoints) * 100)
    : 0;
const averageGoalsFor =
  playedMatches.length > 0
    ? (goalsFor / playedMatches.length).toLocaleString(
        "pt-PT",
        {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }
      )
    : "0,00";

const averageGoalsAgainst =
  playedMatches.length > 0
    ? (goalsAgainst / playedMatches.length).toLocaleString(
        "pt-PT",
        {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        }
      )
    : "0,00";
const getOutcomeKey = match => {
  const isHome =
    isSameTeam(match.homeTeam, teamName);

  const teamGoals =
    isHome ? match.homeScore : match.awayScore;

  const opponentGoals =
    isHome ? match.awayScore : match.homeScore;

  if (teamGoals > opponentGoals) return "win";
  if (teamGoals === opponentGoals) return "draw";
  return "loss";
};

let currentStreakType = null;
let currentStreakCount = 0;
let unbeatenCount = 0;

if (playedMatches.length) {
  currentStreakType =
    getOutcomeKey(playedMatches[0]);

  for (const match of playedMatches) {
    if (getOutcomeKey(match) === currentStreakType) {
      currentStreakCount++;
    } else {
      break;
    }
  }

  for (const match of playedMatches) {
    if (getOutcomeKey(match) !== "loss") {
      unbeatenCount++;
    } else {
      break;
    }
  }
}

const streakText =
  currentStreakType === "win"
    ? currentStreakCount === 1
      ? "Vitória no último jogo"
      : `${currentStreakCount} vitórias consecutivas`
    : currentStreakType === "draw"
      ? currentStreakCount === 1
        ? "Empate no último jogo"
        : `${currentStreakCount} empates consecutivos`
      : currentStreakType === "loss"
        ? currentStreakCount === 1
          ? "Derrota no último jogo"
          : `${currentStreakCount} derrotas consecutivas`
        : "Sem jogos realizados";
    teamStats.innerHTML =
      isNonCompetitiveContext
        ? `
            <div class="team-stat">
              <strong>Formativo</strong>
              <span>Sem estatísticas competitivas</span>
            </div>
          `
        : `
      <div class="team-stat">
        <strong>${playedMatches.length}</strong>
        <span>Jogos realizados</span>
      </div>

      <div class="team-stat">
        <strong>${wins}</strong>
        <span>Vitórias</span>
      </div>

      <div class="team-stat">
        <strong>${draws}</strong>
        <span>Empates</span>
      </div>

      <div class="team-stat">
        <strong>${losses}</strong>
        <span>Derrotas</span>
      </div>

      <div class="team-stat">
        <strong>${goalsFor}</strong>
        <span>Golos marcados</span>
      </div>

      <div class="team-stat">
        <strong>${goalsAgainst}</strong>
        <span>Golos sofridos</span>
      </div>
<div class="team-stat">
  <strong>${goalDifference > 0 ? "+" : ""}${goalDifference}</strong>
  <span>Diferença de golos</span>
</div>

<div class="team-stat">
  <strong>${efficiency}%</strong>
  <span>Aproveitamento</span>
</div>
    `;
teamHomeAway.innerHTML =
  isNonCompetitiveContext
    ? ""
    : `
<div class="team-goal-averages">
  <strong>Médias por jogo</strong>
  <span>⚽ ${averageGoalsFor} marcados</span>
  <span>🛡 ${averageGoalsAgainst} sofridos</span>
</div>
      <div class="team-home-away-card">
        <strong>Casa</strong>
        <span>${homeStats.played} jogos</span>
        <span>${homeStats.wins}V · ${homeStats.draws}E · ${homeStats.losses}D</span>
        <span>Golos ${homeStats.goalsFor}-${homeStats.goalsAgainst}</span>
      </div>

      <div class="team-home-away-card">
        <strong>Fora</strong>
        <span>${awayStats.played} jogos</span>
        <span>${awayStats.wins}V · ${awayStats.draws}E · ${awayStats.losses}D</span>
        <span>Golos ${awayStats.goalsFor}-${awayStats.goalsAgainst}</span>
      </div>
    `;
    const getMatchOutcome = match => {
  const isHome =
    isSameTeam(
      match.homeTeam,
      teamName
    );

  const teamGoals =
    isHome
      ? match.homeScore
      : match.awayScore;

  const opponentGoals =
    isHome
      ? match.awayScore
      : match.homeScore;

  if (teamGoals > opponentGoals) {
    return {
      label: "Vitória",
      className: "is-win"
    };
  }

  if (teamGoals === opponentGoals) {
    return {
      label: "Empate",
      className: "is-draw"
    };
  }

  return {
    label: "Derrota",
    className: "is-loss"
  };
};

const recentForm = lastFive.map(match => {
  const outcome =
    getMatchOutcome(match);

  const shortLabel =
    outcome.className === "is-win"
      ? "V"
      : outcome.className === "is-draw"
        ? "E"
        : "D";

  return `
    <span
      class="team-form-result ${outcome.className}"
      title="${outcome.label}"
      aria-label="${outcome.label}"
    >
      ${shortLabel}
    </span>
  `;
});

teamForm.innerHTML =
  isNonCompetitiveContext
    ? `
        <span class="team-form-empty">
          Sem forma competitiva neste escalão.
        </span>
      `
    : recentForm.length
    ? `
        <div class="team-form-label">
          Forma recente
        </div>

        <div class="team-form-results">
          ${recentForm.join("")}
        </div>
<div class="team-streaks">
  <div>
    <strong>Sequência atual:</strong>
    <span>${streakText}</span>
  </div>

  ${
    unbeatenCount > 1 && currentStreakType !== "loss"
      ? `
<div>
  <span>${unbeatenCount} jogos sem perder</span>
</div>
      `
      : ""
  }
</div>

      `
    : `
        <span class="team-form-empty">
          Sem forma recente disponível.
        </span>
      `;
const getMatchCompetition = match =>
  filteredTeamCompetitionList.find(
    competition =>
      Number(competition.id) ===
      Number(match.competitionId)
  );

const renderRecentResults = (items) => {
  recentResults.innerHTML =
    items.length
      ? items.map(match => {
          const outcome =
            getMatchOutcome(match);

          const competition =
            getMatchCompetition(match);

          return `
<a
  class="team-match team-match-clickable ${outcome.className}"
  href="/match?id=${encodeURIComponent(match.id)}"
  aria-label="Abrir ficha do jogo"
>
              ${
                competition
                  ? `
                    <div class="team-match-meta">
                      <span class="team-match-competition">
                        ${escapeHtml(competition.name)}
                      </span>
                    </div>
                  `
                  : ""
              }

              <div>
                <strong>${renderTeamWithLogo(match.homeTeam)}</strong>
              </div>

              <div class="team-score">
                ${match.homeScore}
                -
                ${match.awayScore}
              </div>

              <div>
                <strong>${renderTeamWithLogo(match.awayTeam)}</strong>
              </div>

              <small>
                <span
                  class="team-match-outcome ${outcome.className}"
                >
                  ${outcome.label}
                </span>

                <span>
                  ${new Date(match.playedAt)
                    .toLocaleDateString("pt-PT")}
                </span>
              </small>
            </a>
          `;
        }).join("")
      : `
          <p class="team-empty">
            Sem resultados recentes.
          </p>
        `;
};

renderRecentResults(lastFive);

if (playedMatches.length > 5) {
  const toggleRecentResults =
    document.createElement("button");

  toggleRecentResults.type = "button";
  toggleRecentResults.className =
    "button button-quiet";

  toggleRecentResults.textContent =
    `Ver todos os resultados (${playedMatches.length})`;

  let showingAllResults = false;

  toggleRecentResults.addEventListener(
    "click",
    () => {
      showingAllResults =
        !showingAllResults;

      renderRecentResults(
        showingAllResults
          ? playedMatches
          : lastFive
      );

      toggleRecentResults.textContent =
        showingAllResults
          ? "Mostrar apenas os últimos 5"
          : `Ver todos os resultados (${playedMatches.length})`;

      recentResults.appendChild(
        toggleRecentResults
      );
    }
  );

  recentResults.appendChild(
    toggleRecentResults
  );
}

const getMatchSide = match => {
  const isHome =
    isSameTeam(
      match.homeTeam,
      teamName
    );

    return isHome ? "Casa" : "Fora";
};

const renderUpcomingMatches = (items) => {
  upcomingMatches.innerHTML =
    items.length
      ? items.map(match => {
          const competition =
            getMatchCompetition(match);

          const side =
            getMatchSide(match);

          const matchDate =
            new Date(match.playedAt);

          const dateText =
            matchDate.toLocaleDateString(
              "pt-PT"
            );

          const timeText =
            matchDate.toLocaleTimeString(
              "pt-PT",
              {
                hour: "2-digit",
                minute: "2-digit"
              }
            );

          return `
<article class="team-match team-upcoming-match">
              <div class="team-match-meta">
                <span class="team-match-side">
                  ${side}
                </span>

                ${
                  competition
                    ? `
                      <span class="team-match-competition">
                        ${escapeHtml(competition.name)}
                      </span>
                    `
                    : ""
                }
              </div>

              <div>
                <strong>${renderTeamWithLogo(match.homeTeam)}</strong>
              </div>

              <div class="team-score">
                vs
              </div>

              <div>
                <strong>${renderTeamWithLogo(match.awayTeam)}</strong>
              </div>

              <small class="team-match-details">
                <span>
                  ${dateText} · ${timeText}
                </span>

                ${
                  match.venue
                    ? `
                      <span>
                        ${escapeHtml(match.venue)}
                      </span>
                    `
                    : ""
                }
              </small>
            </article>
          `;
        }).join("")
      : `
          <p class="team-empty">
            Sem próximos jogos.
          </p>
        `;
};

renderUpcomingMatches(nextFive);

if (upcoming.length > 1) {
  const toggleUpcomingMatches =
    document.createElement("button");

  toggleUpcomingMatches.type = "button";
  toggleUpcomingMatches.className =
    "button button-quiet";

  toggleUpcomingMatches.textContent =
    `Ver todos os próximos jogos (${upcoming.length})`;

  let showingAllUpcoming = false;

  toggleUpcomingMatches.addEventListener(
    "click",
    () => {
      showingAllUpcoming =
        !showingAllUpcoming;

      renderUpcomingMatches(
        showingAllUpcoming
          ? upcoming
          : nextFive
      );

      toggleUpcomingMatches.textContent =
        showingAllUpcoming
          ? "Mostrar apenas os próximos 5"
          : `Ver todos os próximos jogos (${upcoming.length})`;

      upcomingMatches.appendChild(
        toggleUpcomingMatches
      );
    }
  );

  upcomingMatches.appendChild(
    toggleUpcomingMatches
  );
}

  } catch (error) {
    console.error("TEAM_PAGE_ERROR", error);

    teamSummary.textContent =
      "Não foi possível carregar os dados da equipa.";
  }
})();
// Navegação dos separadores da página da equipa
const teamTabs = document.querySelectorAll(".team-tab");

function updateActiveTeamTab() {
  const currentHash = window.location.hash;

  teamTabs.forEach(tab => {
    const isActive = currentHash
      ? tab.getAttribute("href") === currentHash
      : tab.getAttribute("href") === "#";

    tab.classList.toggle("active", isActive);

    if (isActive) {
      tab.setAttribute("aria-current", "location");
    } else {
      tab.removeAttribute("aria-current");
    }
  });
}

window.addEventListener("hashchange", updateActiveTeamTab);

updateActiveTeamTab();
