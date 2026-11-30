import pool from "../config/database";

type Standing = {
  competitionId: number;
groupName: string;
  teamName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
};

export async function rebuildStandings(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query("TRUNCATE TABLE standings RESTART IDENTITY");

    const { rows } = await client.query(`
      SELECT
        m.competition_id,
        m.group_name,
        m.home_team,
        m.away_team,
        m.home_score,
        m.away_score
      FROM matches m
      JOIN competitions c
        ON c.id = m.competition_id
      WHERE m.status = 'played'
        AND m.home_score IS NOT NULL
        AND m.away_score IS NOT NULL
        AND c.competition_format IN (
          'league',
          'group_knockout'
        )
    `);

    const standings = new Map<string, Standing>();

const competitionsWithGroups =
  new Set<number>(
    rows
      .filter(match =>
        String(match.group_name || "").trim() !== ""
      )
      .map(match =>
        Number(match.competition_id)
      )
  );

    const getTeam = (
  competitionId: number,
  groupName: string,
  teamName: string
): Standing => {
      const key =
  `${competitionId}:${groupName}:${teamName}`;

      if (!standings.has(key)) {
        standings.set(key, {
          competitionId,
groupName,
          teamName,
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          goalDifference: 0,
          points: 0
        });
      }

      return standings.get(key)!;
    };

for (const match of rows) {
  const competitionId =
    Number(match.competition_id);

  const groupName =
    String(match.group_name || "").trim();

  if (
    competitionsWithGroups.has(competitionId) &&
    !groupName
  ) {
    console.warn(
      "STANDINGS_SKIP_MATCH_WITHOUT_GROUP",
      {
        competitionId,
        homeTeam: match.home_team,
        awayTeam: match.away_team
      }
    );

    continue;
  }

  const home = getTeam(
    competitionId,
    groupName,
    match.home_team
  );

      const away = getTeam(
  competitionId,
  groupName,
  match.away_team
);

      const hs = Number(match.home_score);
      const as = Number(match.away_score);

      home.played++;
      away.played++;

      home.goalsFor += hs;
      home.goalsAgainst += as;

      away.goalsFor += as;
      away.goalsAgainst += hs;

      if (hs > as) {
        home.wins++;
        home.points += 3;
        away.losses++;
      } else if (hs < as) {
        away.wins++;
        away.points += 3;
        home.losses++;
      } else {
        home.draws++;
        away.draws++;
        home.points++;
        away.points++;
      }
    }

    for (const team of standings.values()) {
      team.goalDifference =
        team.goalsFor - team.goalsAgainst;

      await client.query(
        `
        INSERT INTO standings (
          competition_id,
group_name,
team_name,
          played,
          wins,
          draws,
          losses,
          goals_for,
          goals_against,
          goal_difference,
          points
        )
        VALUES (
  $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11
)	
        `,
        [
  team.competitionId,
  team.groupName,
  team.teamName,
          team.played,
          team.wins,
          team.draws,
          team.losses,
          team.goalsFor,
          team.goalsAgainst,
          team.goalDifference,
          team.points
        ]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}