(() => {
  "use strict";

  const searchInput =
    document.getElementById("playerPhotoSearch");

  const statusElement =
    document.getElementById("playerPhotoSearchStatus");

  const resultsElement =
    document.getElementById("playerPhotoResults");

  if (!searchInput || !statusElement || !resultsElement) {
    return;
  }

  let searchTimer = null;
  let currentRequest = null;
  let searchVersion = 0;

  function showStatus(message) {
    statusElement.textContent = message;
  }

  function clearResults() {
    resultsElement.replaceChildren();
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