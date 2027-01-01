(() => {
  "use strict";

  const searchInput =
    document.getElementById("playerPhotoSearch");

  const statusElement =
    document.getElementById("playerPhotoSearchStatus");

  const resultsElement =
    document.getElementById("playerPhotoResults");
  const historySection =
    document.getElementById("playerPhotoHistorySection");

  const historyPlayer =
    document.getElementById("playerPhotoHistoryPlayer");

  const historyStatus =
    document.getElementById("playerPhotoHistoryStatus");

  const historyResults =
    document.getElementById("playerPhotoHistoryResults");

  if (!searchInput || !statusElement || !resultsElement) {
    return;
  }

  let searchTimer = null;
  let currentRequest = null;
  let searchVersion = 0;
  let historyRequest = null;
  let historyVersion = 0;

  function showStatus(message) {
    statusElement.textContent = message;
  }

  function clearResults() {
    resultsElement.replaceChildren();
  }
  async function loadPlayerHistory(player) {
    if (
      !historySection ||
      !historyPlayer ||
      !historyStatus ||
      !historyResults
    ) {
      return;
    }

    historyRequest?.abort();

    const version = ++historyVersion;
    const controller = new AbortController();
    historyRequest = controller;

    const id = Number(player.fpfPlayerId);

    historySection.hidden = false;
    historyPlayer.textContent =
      `${player.displayName} (FPF: ${id})`;

    historyResults.replaceChildren();
    historyStatus.textContent =
      "A carregar histórico de autorizações...";

    try {
      const response = await fetch(
        `/api/admin/player-photos/authorizations/${id}`,
        {
          credentials: "same-origin",
          signal: controller.signal
        }
      );

      if (version !== historyVersion) return;

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        historyStatus.textContent =
          "Sessão sem autorização administrativa.";
        return;
      }

      if (!response.ok) {
        throw new Error("Erro ao consultar histórico.");
      }

      const data = await response.json();

      if (version !== historyVersion) return;

      const authorizations =
        Array.isArray(data.authorizations)
          ? data.authorizations
          : [];

      if (authorizations.length === 0) {
        historyStatus.textContent =
          "Este jogador ainda não possui autorizações registadas.";
        return;
      }

      historyStatus.textContent =
        `${authorizations.length} autorização(ões) encontrada(s).`;

      for (const authorization of authorizations) {
        const card = document.createElement("article");
        card.className = "photo-admin-player";

        const title = document.createElement("strong");
        title.textContent =
          `Autorização #${authorization.id}`;

        const details = document.createElement("div");

        const fields = [
          ["Estado", authorization.status],
          ["Origem", authorization.photoSource],
          ["Comprovativo", authorization.evidenceReference],
          ["Autorizado por", authorization.authorizedBy],
          ["Âmbito", authorization.authorizationScope],
          ["Validade", authorization.authorizationExpiresAt],
          ["Registado em", authorization.createdAt]
        ];

        for (const [label, value] of fields) {
          const line = document.createElement("p");
          line.textContent =
            `${label}: ${value ?? "Não definido"}`;
          details.appendChild(line);
        }

        card.append(title, details);
        historyResults.appendChild(card);
      }

    } catch (error) {
      if (error.name === "AbortError") return;
      if (version !== historyVersion) return;

      console.error("ADMIN_PLAYER_HISTORY_ERROR", error);

      historyStatus.textContent =
        "Não foi possível consultar o histórico.";
    } finally {
      if (historyRequest === controller) {
        historyRequest = null;
      }
    }
  }
  function showPlayers(players) {
    clearResults();

    if (players.length === 0) {
      showStatus("Nenhum jogador encontrado.");
      return;
    }

    showStatus(
      `${players.length} jogador(es) encontrado(s).`
    );

    for (const player of players) {
      const id = Number(player.fpfPlayerId);

      if (!Number.isSafeInteger(id) || id <= 0) {
        continue;
      }

      const card = document.createElement("button");

      card.type = "button";
      card.className = "photo-admin-player";
      card.dataset.fpfPlayerId = String(id);

      const name = document.createElement("strong");
      name.textContent =
        String(player.displayName || "Jogador");

      const identifier = document.createElement("span");
      identifier.textContent = `ID FPF: ${id}`;

      card.append(name, identifier);

      card.addEventListener("click", () => {
        resultsElement
          .querySelectorAll(".photo-admin-player")
          .forEach(element => {
            element.classList.remove("selected");
            element.setAttribute("aria-pressed", "false");
          });

        card.classList.add("selected");
        card.setAttribute("aria-pressed", "true");

        showStatus(
          `Jogador selecionado: ${player.displayName}. ` +
          "A gestão de fotografias ainda não está disponível."
        );

        void loadPlayerHistory(player);
      });
      card.setAttribute("aria-pressed", "false");
      resultsElement.appendChild(card);
    }
  }

  async function searchPlayers(term, version) {
    currentRequest?.abort();

    const controller = new AbortController();
    currentRequest = controller;

    try {
      showStatus("A pesquisar jogadores...");
      clearResults();

      const response = await fetch(
        `/api/admin/player-photos/search?q=${
          encodeURIComponent(term)
        }`,
        {
          credentials: "same-origin",
          signal: controller.signal
        }
      );

      if (version !== searchVersion) return;

      if (response.status === 401 ||
          response.status === 403) {
        showStatus(
          "Sessão sem autorização. " +
          "Volte a iniciar sessão como administrador."
        );
        return;
      }

      if (!response.ok) {
        throw new Error("Erro na pesquisa.");
      }

      const data = await response.json();

      if (version !== searchVersion) return;

      showPlayers(
        Array.isArray(data.players) ? data.players : []
      );

    } catch (error) {
      if (error.name === "AbortError") return;
      if (version !== searchVersion) return;

      console.error("ADMIN_PLAYER_SEARCH_ERROR", error);

      clearResults();
      showStatus(
        "Não foi possível pesquisar os jogadores."
      );
    } finally {
      if (currentRequest === controller) {
        currentRequest = null;
      }
    }
  }

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    currentRequest?.abort();

    const term = searchInput.value.trim();
    const version = ++searchVersion;

    if (!term) {
      clearResults();
      showStatus(
        "Escreva um nome ou identificador FPF para pesquisar."
      );
      return;
    }

    if (term.length > 100) {
      clearResults();
      showStatus(
        "A pesquisa não pode ultrapassar 100 caracteres."
      );
      return;
    }

    searchTimer = setTimeout(() => {
      void searchPlayers(term, version);
    }, 300);
  });
})();