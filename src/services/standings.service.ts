import pool from "../config/database";
import {
  calculateStandings,
  type StandingMatch
} from "./standings-calculation.service";

export async function rebuildStandings(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query("TRUNCATE TABLE standings RESTART IDENTITY");

    const { rows } = await client.query(`
      SELECT
        m.competition_id,
        m.group_name,
        m.phase_name,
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

    const matches: StandingMatch[] =
      rows.map(match => ({
        competitionId:
          Number(match.competition_id),
        groupName:
          match.group_name == null
            ? null
            : String(match.group_name),
        phaseName:
          match.phase_name == null
            ? null
            : String(match.phase_name),
        homeTeam:
          String(match.home_team),
        awayTeam:
          String(match.away_team),
        homeScore:
          Number(match.home_score),
        awayScore:
          Number(match.away_score)
      }));

    const calculation =
      calculateStandings(matches);

    for (
      const skippedMatch
      of calculation.skippedMatches
    ) {
      console.warn(
        "STANDINGS_SKIP_MATCH_WITHOUT_GROUP",
        {
          competitionId:
            skippedMatch.competitionId,
          homeTeam:
            skippedMatch.homeTeam,
          awayTeam:
            skippedMatch.awayTeam
        }
      );
    }

    const standings =
      calculation.standings;

    for (const team of standings) {
      await client.query(
        `
        INSERT INTO standings (
          competition_id,
          group_name,
          phase_name,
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
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12
        )
        `,
        [
          team.competitionId,
          team.groupName,
          team.phaseName ?? null,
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