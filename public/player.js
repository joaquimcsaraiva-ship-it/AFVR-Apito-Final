(async () => {
  const nameElement = document.getElementById("playerName");
  const metaElement = document.getElementById("playerMeta");

  const params = new URLSearchParams(window.location.search);
  const fpfPlayerId = params.get("id");

  if (!fpfPlayerId || !/^[1-9]\d*$/.test(fpfPlayerId)) {
    nameElement.textContent = "Jogador inválido";
    metaElement.textContent =
      "O identificador do jogador não é válido.";
    return;
  }

  try {
    const response = await fetch(
      `/api/players/${encodeURIComponent(fpfPlayerId)}`
    );

    if (!response.ok) {
      throw new Error(
        response.status === 404
          ? "Jogador não encontrado."
          : "Não foi possível carregar o jogador."
      );
    }

    const player = await response.json();

    nameElement.textContent =
      player.displayName || "Jogador";

    metaElement.textContent =
      `Identificador FPF: ${player.fpfPlayerId}`;

    document.title =
      `${player.displayName} | AFVR Apito Final`;
    // Estatísticas das participações registadas
    const statsElement = document.getElementById("playerStats");
    const matchesElement = document.getElementById("playerMatches");

    const appearances = Array.isArray(player.appearances)
      ? player.appearances
      : [];

    const stats = {
      appearances: appearances.length,
      starts: appearances.filter(
        match => match.role === "starter"
      ).length,
      substitutions: appearances.filter(
        match => match.role === "substitute"
      ).length
    };

    statsElement.replaceChildren();

    const statItems = [
      ["Jogos registados", stats.appearances],
      ["Titularidades", stats.starts],
      ["Como suplente", stats.substitutions]
    ];

    for (const [label, value] of statItems) {
      const card = document.createElement("div");
      card.className = "player-stat-card";

      const number = document.createElement("strong");
      number.textContent = String(value);

      const description = document.createElement("span");
      description.textContent = label;

      card.append(number, description);
      statsElement.appendChild(card);
    }

    // Histórico de jogos
    matchesElement.replaceChildren();

    if (appearances.length === 0) {
      matchesElement.textContent =
        "Ainda não existem participações registadas.";
    } else {
      for (const match of appearances) {
        const matchId = Number(match.matchId);

        if (!Number.isSafeInteger(matchId) || matchId <= 0) {
          continue;
        }

        const card = document.createElement("a");
        card.className = "player-match-card";
        card.href = `/match?id=${matchId}`;

        const title = document.createElement("strong");
        title.textContent =
          `${match.homeTeam} - ${match.awayTeam}`;

        const date = document.createElement("span");

        const parsedDate = match.playedAt
          ? new Date(match.playedAt)
          : null;

        date.textContent =
          parsedDate && !Number.isNaN(parsedDate.getTime())
            ? parsedDate.toLocaleDateString("pt-PT", {
                timeZone: "Europe/Lisbon"
              })
            : "Data não disponível";

        const participation = document.createElement("span");

        const teamName = match.clubName ||
  (match.team === "home"
    ? match.homeTeam
    : match.awayTeam);

        const role = match.role === "starter"
          ? "Titular"
          : "Suplente";

        participation.textContent =
          `${teamName} | ${role} | Camisola ${
            match.shirtNumber ?? "-"
          }`;

        card.append(title, date, participation);
        matchesElement.appendChild(card);
      }
    }
  } catch (error) {
    nameElement.textContent = "Erro ao carregar jogador";

    metaElement.textContent =
      error instanceof Error
        ? error.message
        : "Ocorreu um erro inesperado.";
  }
})();