import "dotenv/config";

import pool from "../config/database";

const EXPECTED_DATABASE =
  "afvr_resultados_fpf_integration";

async function assertSafeDatabase(): Promise<void> {
  const result = await pool.query(`
    SELECT
      current_database() AS database_name,
      inet_server_addr()::text AS server_address,
      inet_server_port() AS server_port
  `);

  const current = result.rows[0];

  if (
    !current ||
    current.database_name !== EXPECTED_DATABASE ||
    Number(current.server_port) !== 5432 ||
    !["::1/128", "::1", "127.0.0.1/32", "127.0.0.1"]
      .includes(String(current.server_address))
  ) {
    throw new Error(
      "TESTE BLOQUEADO: destino PostgreSQL inesperado."
    );
  }
}
interface DatabaseCounts {
  competitions: number;
  matches: number;
  players: number;
  events: number;
}

async function getDatabaseCounts(): Promise<DatabaseCounts> {
  await assertSafeDatabase();

  const result = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM competitions) AS competitions,
      (SELECT COUNT(*) FROM matches) AS matches,
      (SELECT COUNT(*) FROM match_players) AS players,
      (SELECT COUNT(*) FROM match_events) AS events
  `);

  const row = result.rows[0];

  return {
    competitions: Number(row.competitions),
    matches: Number(row.matches),
    players: Number(row.players),
    events: Number(row.events)
  };
}
async function cleanupTestData(
  competitionId: number | null,
  matchId: number | null
): Promise<void> {
  await assertSafeDatabase();

  if (competitionId === null && matchId === null) {
    console.log("LIMPEZA_DISPENSADA: sem registos temporarios.");
    return;
  }

  if (
    !Number.isSafeInteger(competitionId) ||
    !Number.isSafeInteger(matchId) ||
    competitionId! <= 0 ||
    matchId! <= 0
  ) {
    throw new Error(
      "LIMPEZA BLOQUEADA: identificadores invalidos."
    );
  }

  console.log(
    "LIMPEZA_PREPARADA",
    { competitionId, matchId }
  );
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const verification = await client.query(
    `
      SELECT
        c.id AS competition_id,
        c.name AS competition_name,
        m.id AS match_id,
        m.home_team,
        m.away_team
      FROM competitions c
      JOIN matches m
        ON m.competition_id = c.id
      WHERE c.id = $1
        AND m.id = $2
      FOR UPDATE OF c, m
    `,
    [competitionId, matchId]
  );

  const row = verification.rows[0];

  if (
    verification.rowCount !== 1 ||
    row.competition_name !== "AFVR_TESTE_MATCH_DETAILS" ||
    row.home_team !== "Equipa Teste A" ||
    row.away_team !== "Equipa Teste B"
  ) {
    throw new Error(
      "LIMPEZA BLOQUEADA: identidade dos registos inesperada."
    );
  }
    const associated = await client.query(
      `
        SELECT
          (
            SELECT COUNT(*)
            FROM matches
            WHERE competition_id = $1
          ) AS matches_count,
          (
            SELECT COUNT(*)
            FROM match_players
            WHERE match_id = $2
          ) AS players_count,
          (
            SELECT COUNT(*)
            FROM match_events
            WHERE match_id = $2
          ) AS events_count,
          (
            SELECT COUNT(*)
            FROM match_sources
            WHERE match_id = $2
          ) AS sources_count,
          (
            SELECT COUNT(*)
            FROM standings
            WHERE competition_id = $1
          ) AS standings_count
      `,
      [competitionId, matchId]
    );

    const counts = associated.rows[0];

    if (
      !counts ||
      Number(counts.matches_count) !== 1 ||
      Number(counts.players_count) !== 2 ||
      Number(counts.events_count) !== 2 ||
      Number(counts.sources_count) !== 0 ||
      Number(counts.standings_count) !== 0
    ) {
      throw new Error(
        "LIMPEZA BLOQUEADA: existem registos associados inesperados."
      );
    }

    console.log("REGISTOS_ASSOCIADOS_VERIFICADOS");
    const playersCheck = await client.query(
      `
        SELECT
          name,
          team,
          role,
          shirt_number
        FROM match_players
        WHERE match_id = $1
        ORDER BY team, name
      `,
      [matchId]
    );

    const expectedPlayers = [
      {
        name: "Jogador Teste B",
        team: "away",
        role: "starter",
        shirt_number: 10
      },
      {
        name: "Jogador Teste A",
        team: "home",
        role: "starter",
        shirt_number: 9
      }
    ];

    const actualPlayers = playersCheck.rows.map(
      (player) => ({
        name: player.name,
        team: player.team,
        role: player.role,
        shirt_number: Number(player.shirt_number)
      })
    );

    if (
      JSON.stringify(actualPlayers) !==
      JSON.stringify(expectedPlayers)
    ) {
      throw new Error(
        "LIMPEZA BLOQUEADA: jogadores inesperados."
      );
    }

    console.log("JOGADORES_TEMPORARIOS_VALIDADOS");
    const eventsCheck = await client.query(
      `
        SELECT
          event_type,
          player_name,
          minute
        FROM match_events
        WHERE match_id = $1
        ORDER BY event_type, player_name
      `,
      [matchId]
    );

    const expectedEvents = [
      {
        event_type: "goal",
        player_name: "Jogador Teste A",
        minute: 25
      },
      {
        event_type: "yellow_card",
        player_name: "Jogador Teste B",
        minute: 40
      }
    ];

    const actualEvents = eventsCheck.rows.map(
      (event) => ({
        event_type: event.event_type,
        player_name: event.player_name,
        minute: Number(event.minute)
      })
    );

    if (
      actualEvents.length !== expectedEvents.length ||
      actualEvents.some(
        (event, index) =>
          event.event_type !== expectedEvents[index].event_type ||
          event.player_name !== expectedEvents[index].player_name ||
          !Number.isSafeInteger(event.minute) ||
          event.minute !== expectedEvents[index].minute
      )
    ) {
      throw new Error(
        "LIMPEZA BLOQUEADA: acontecimentos inesperados."
      );
    }

    console.log("ACONTECIMENTOS_TEMPORARIOS_VALIDADOS");
    console.table(counts);
    console.log("IDENTIDADE_DOS_REGISTOS_CONFIRMADA");

    console.log(
      "MODO READ-ONLY: nenhuma eliminacao executada."
    );

    await client.query("ROLLBACK");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
async function main(): Promise<void> {
  let testCompetitionId: number | null = null;
  let testMatchId: number | null = null;
  await assertSafeDatabase();
  const initialCounts = await getDatabaseCounts();

  console.log("ESTADO_INICIAL_BASE_INTEGRACAO");
  console.table(initialCounts);

  if (
    initialCounts.competitions !== 0 ||
    initialCounts.matches !== 0 ||
    initialCounts.players !== 0 ||
    initialCounts.events !== 0
  ) {
    throw new Error(
      "TESTE BLOQUEADO: a base de integração não está vazia."
    );
  }
  console.log(
    "BASE_DE_INTEGRACAO_CONFIRMADA"
  );
  try {
    // Preparacao do teste transacional PostgreSQL.
    // Nenhuma operacao de escrita esta ativada.

    console.log(
      "TESTE_TRANSACIONAL_COM_ROLLBACK_ATIVADO"
    );

    console.log(
      "PROTECOES_TRANSACIONAIS_EM_PREPARACAO"
    );
    // Estrutura transacional preparada.
    // Nenhuma insercao ou eliminacao e executada.
    const transactionClient = await pool.connect();

    try {
      await transactionClient.query("BEGIN");
      // Confirmar a identidade da ligacao transacional.
      const connectionCheck = await transactionClient.query<{
        database_name: string;
        server_address: string | null;
        server_port: number | null;
      }>(`
        SELECT
          current_database() AS database_name,
          inet_server_addr()::text AS server_address,
          inet_server_port() AS server_port
      `);

      const connection = connectionCheck.rows[0];

      if (
        !connection ||
        connection.database_name !==
          "afvr_resultados_fpf_integration" ||
        !["::1", "::1/128", "127.0.0.1", "127.0.0.1/32"].includes(
          String(connection.server_address)
        ) ||
        Number(connection.server_port) !== 5432
      ) {
        throw new Error(
          "TESTE BLOQUEADO: ligacao PostgreSQL nao autorizada."
        );
      }

      console.log(
        "LIGACAO_TRANSACIONAL_AUTORIZADA"
      );
      // Preparacao da competicao ficticia.
      // Insercao temporaria protegida por ROLLBACK.
      const testCompetitionData = {
        name: "AFVR_TESTE_MATCH_DETAILS",
        season: "2026/2027",
        sport: "football"
      };

      console.log(
        "COMPETICAO_FICTICIA_PREPARADA",
        testCompetitionData
      );
      // Insercao temporaria na transacao de integracao.
      const competitionInsert = await transactionClient.query<{
        id: number;
      }>(
        `
          INSERT INTO competitions (
            name,
            season,
            sport
          )
          VALUES ($1, $2, $3)
          RETURNING id
        `,
        [
          testCompetitionData.name,
          testCompetitionData.season,
          testCompetitionData.sport
        ]
      );

      const insertedCompetitionId = Number(
        competitionInsert.rows[0]?.id
      );

      if (
        !Number.isSafeInteger(insertedCompetitionId) ||
        insertedCompetitionId <= 0
      ) {
        throw new Error(
          "TESTE BLOQUEADO: identificador da competicao invalido."
        );
      }

      console.log(
        "COMPETICAO_TEMPORARIA_INSERIDA",
        insertedCompetitionId
      );
      // Preparacao do jogo ficticio.
      // Nenhuma insercao e executada.
      const testMatchData = {
        homeTeam: "Equipa Teste A",
        awayTeam: "Equipa Teste B",
        status: "scheduled",
        source: "fpf"
      };

      console.log(
        "JOGO_FICTICIO_PREPARADO",
        testMatchData
      );
      // Insercao temporaria do jogo na mesma transacao.
      const matchInsert = await transactionClient.query<{
        id: number;
      }>(
        `
          INSERT INTO matches (
            competition_id,
            home_team,
            away_team,
            status,
            source
          )
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id
        `,
        [
          insertedCompetitionId,
          testMatchData.homeTeam,
          testMatchData.awayTeam,
          testMatchData.status,
          testMatchData.source
        ]
      );

      const insertedMatchId = Number(
        matchInsert.rows[0]?.id
      );

      if (
        !Number.isSafeInteger(insertedMatchId) ||
        insertedMatchId <= 0
      ) {
        throw new Error(
          "TESTE BLOQUEADO: identificador do jogo invalido."
        );
      }

      console.log(
        "JOGO_TEMPORARIO_INSERIDO",
        insertedMatchId
      );
      // Preparacao dos jogadores ficticios.
      // Nenhuma insercao e executada.
      const testPlayersData = [
        {
          name: "Jogador Teste A",
          team: "home",
          role: "starter",
          shirtNumber: 9
        },
        {
          name: "Jogador Teste B",
          team: "away",
          role: "starter",
          shirtNumber: 10
        }
      ];

      console.log(
        "JOGADORES_FICTICIOS_PREPARADOS",
        testPlayersData
      );
      // Insercao temporaria dos jogadores na mesma transacao.
      for (const player of testPlayersData) {
        await transactionClient.query(
          `
            INSERT INTO match_players (
              match_id,
              team,
              role,
              shirt_number,
              name
            )
            VALUES ($1, $2, $3, $4, $5)
          `,
          [
            insertedMatchId,
            player.team,
            player.role,
            player.shirtNumber,
            player.name
          ]
        );
      }

      console.log(
        "JOGADORES_TEMPORARIOS_INSERIDOS",
        testPlayersData.length
      );
      // Preparacao dos acontecimentos ficticios.
      // Nenhuma insercao e executada.
      const testEventsData = [
        {
          eventType: "goal",
          playerName: "Jogador Teste A",
          minute: 25
        },
        {
          eventType: "yellow_card",
          playerName: "Jogador Teste B",
          minute: 40
        }
      ];

      console.log(
        "ACONTECIMENTOS_FICTICIOS_PREPARADOS",
        testEventsData
      );
      // Insercao temporaria dos acontecimentos.
      // Todos os registos serao revertidos por ROLLBACK.
      for (const event of testEventsData) {
        await transactionClient.query(
          `
            INSERT INTO match_events (
              match_id,
              event_type,
              minute,
              player_name
            )
            VALUES ($1, $2, $3, $4)
          `,
          [
            insertedMatchId,
            event.eventType,
            event.minute,
            event.playerName
          ]
        );
      }

      console.log(
        "ACONTECIMENTOS_TEMPORARIOS_INSERIDOS",
        testEventsData.length
      );
      // Verificar os acontecimentos dentro da transacao.
      const eventsVerification = await transactionClient.query<{
        event_type: string;
        player_name: string | null;
        minute: number | null;
      }>(
        `
          SELECT
            event_type,
            player_name,
            minute
          FROM match_events
          WHERE match_id = $1
          ORDER BY event_type, player_name
        `,
        [insertedMatchId]
      );

      const actualEvents = eventsVerification.rows.map(
        (event) => ({
          eventType: event.event_type,
          playerName: event.player_name,
          minute: Number(event.minute)
        })
      );

      const expectedEvents = [...testEventsData].sort(
        (a, b) => a.eventType.localeCompare(b.eventType)
      );

      if (
        JSON.stringify(actualEvents) !==
        JSON.stringify(expectedEvents)
      ) {
        throw new Error(
          "TESTE FALHOU: acontecimentos temporarios inesperados."
        );
      }

      console.log(
        "ACONTECIMENTOS_TEMPORARIOS_VERIFICADOS"
      );
      console.log(
        "TRANSACAO_POSTGRESQL_COM_INSERCAO_TEMPORARIA"
      );
    } finally {
      try {
        await transactionClient.query("ROLLBACK");

        console.log(
          "TRANSACAO_POSTGRESQL_REVERTIDA"
        );
      } finally {
        transactionClient.release();
      }
    }
  } finally {
    await cleanupTestData(
      testCompetitionId,
      testMatchId
    );
    console.log(
      "VERIFICACAO_FINAL_BASE_INTEGRACAO"
    );

    const finalCounts = await getDatabaseCounts();

    console.table(finalCounts);

    if (
      finalCounts.competitions !== initialCounts.competitions ||
      finalCounts.matches !== initialCounts.matches ||
      finalCounts.players !== initialCounts.players ||
      finalCounts.events !== initialCounts.events
    ) {
      throw new Error(
        "TESTE FALHOU: a base de integração não regressou ao estado inicial."
      );
    }
  }
  console.log(
    "TESTE_CONCLUIDO: alteracoes transacionais revertidas."
  );
}

main()
  .catch((error) => {
    console.error(
      "TESTE_PROTECAO_FALHOU",
      error
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });