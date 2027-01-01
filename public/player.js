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

  } catch (error) {
    nameElement.textContent = "Erro ao carregar jogador";

    metaElement.textContent =
      error instanceof Error
        ? error.message
        : "Ocorreu um erro inesperado.";
  }
})();