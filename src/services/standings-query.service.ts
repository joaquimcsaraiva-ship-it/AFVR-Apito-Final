import * as repository
  from "../repositories/standings.repository";

import {
  assignPositionsByGroup
} from "./standings-position.service";

export async function getByCompetitionId(
  competitionId: number
) {
  const standings =
    await repository.getByCompetitionId(
      competitionId
    );

  return assignPositionsByGroup(standings);
}