import pool from "../config/database";

import {
  calculatePhaseTotalPoints
} from "./competition-phase-points.service";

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
    if (calculation.skippedMatches.length > 0) {
      throw new Error(
        "Reconstrução interrompida: " +
        `${calculation.skippedMatches.length} ` +
        "jogo(s) ignorado(s) por falta de grupo."
      );
    }
    const standings =
      calculation.standings;
    const firstPhasePoints = new Map<string, number>();

    for (const team of standings) {
      if (
        team.competitionId === 13 &&
        team.phaseName === "1.ª Fase"
      ) {
        firstPhasePoints.set(
          team.teamName,
          team.points
        );
      }
    }

    for (const team of standings) {
      let fractionalPoints = null;

      if (
        team.competitionId === 13 &&
        team.phaseName === "2.ª Fase"
      ) {
        const firstPoints =
          firstPhasePoints.get(team.teamName);

        if (firstPoints === undefined) {
          throw new Error(
            `Pontos da primeira fase não encontrados para ${team.teamName}.`
          );
        }

        fractionalPoints =
          calculatePhaseTotalPoints(
            firstPoints,
            team.points
          );
      }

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
          points,
          points_numerator,
          points_denominator
        )
        VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14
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
          team.points,
          fractionalPoints?.numerator ?? null,
          fractionalPoints?.denominator ?? null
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