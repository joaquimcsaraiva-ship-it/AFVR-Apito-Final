import {
  parseFpfMatchDetail,
  type FpfMatchDetail
} from "./fpf-match-detail-parser.service";

import {
  findMatchIdByFpfMatchId,
  replaceMatchDetails
} from "../repositories/match-detail.repository";

export interface PersistFpfMatchDetailResult {
  matchId: number;
  fpfMatchId: number;
  playersSaved: number;
  eventsSaved: number;
}

export async function persistParsedFpfMatchDetail(
  fpfMatchId: number,
  detail: FpfMatchDetail
): Promise<PersistFpfMatchDetailResult> {
  if (
    detail.players.length === 0 &&
    detail.events.length === 0
  ) {
    throw new Error(
      "Ficha FPF sem jogadores nem eventos."
    );
  }

  const matchId =
    await findMatchIdByFpfMatchId(
      fpfMatchId
    );

  if (matchId === null) {
    throw new Error(
      `O jogo FPF ${fpfMatchId} não existe localmente.`
    );
  }

  const persisted =
    await replaceMatchDetails(
      matchId,
      detail,
      {
        onlyIfEmpty: true,
        expectedExternalId: `fpf:${fpfMatchId}`,
        expectedStatus: "played"
      }
    );

  return {
    matchId: persisted.matchId,
    fpfMatchId,
    playersSaved: persisted.playersSaved,
    eventsSaved: persisted.eventsSaved
  };
}

export async function persistFpfMatchDetail(
  fpfMatchId: number,
  html: string
): Promise<PersistFpfMatchDetailResult> {
  const detail =
    parseFpfMatchDetail(html);

  return persistParsedFpfMatchDetail(
    fpfMatchId,
    detail
  );
}
