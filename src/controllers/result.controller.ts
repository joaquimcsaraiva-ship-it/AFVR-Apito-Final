import { rebuildStandings }
  from "../services/standings.service";
import type { Request, Response } from "express";
import {
  fetchAfvrResults
} from "../services/afvr.service";
import * as repository from "../repositories/result.repository";
import * as matchDetailRepository
  from "../repositories/match-detail.repository";
import * as syncStatusRepository
  from "../repositories/sync-status.repository";
import {
  listRecentSyncRuns
} from "../repositories/sync-run-history.repository";
import {
  fetchFpfCompetitionMatches,
  listFpfCompetitions
} from "../services/fpf.service";
import {
  externalResultSourceSchema,
  fpfCompetitionsQuerySchema,
  fpfSyncSchema,
  manualResultSchema,
  resultUploadSchema
} from "../validators/result.validator";
import {
  getFpfBulkSyncStatus as getBulkSyncStatus,
  runFpfBulkSync
} from "../services/fpf-bulk-sync.service";

function sendValidationError(res: Response, message: string): void {
  res.status(400).json({ message });
}
export async function getPublicMatchDetails(
  req: Request,
  res: Response
): Promise<void> {
  const matchId = Number(req.params.matchId);

  if (
    !Number.isSafeInteger(matchId) ||
    matchId <= 0
  ) {
    sendValidationError(
      res,
      "Indique um jogo válido."
    );
    return;
  }

  const details =
    await matchDetailRepository.getMatchDetails(
      matchId
    );

  res.json(details);
}
export async function getById(
  req: Request,
  res: Response
): Promise<void> {
  const matchId = Number(req.params.matchId);

  if (
    !Number.isSafeInteger(matchId) ||
    matchId <= 0
  ) {
    sendValidationError(
      res,
      "Indique um jogo válido."
    );
    return;
  }

  const match =
    await repository.getMatchById(matchId);

  if (!match) {
    res.status(404).json({
      message: "Jogo não encontrado."
    });
    return;
  }

  res.json(match);
}
export async function getByCompetition(req: Request, res: Response): Promise<void> {
  const competitionId = Number(req.query.competitionId);
  if (!Number.isInteger(competitionId) || competitionId <= 0) {
    sendValidationError(res, "Indique uma competição válida.");
    return;
  }
  res.json(await repository.listByCompetition(competitionId));
}
export async function search(
  req: Request,
  res: Response
): Promise<void> {

  console.log(
    "SEARCH_QUERY",
    req.query.q
  );

  const query =
    String(req.query.q || "").trim();

  if (!query) {
    res.json([]);
    return;
  }

  const matches =
    await repository.searchMatches(query);

  console.log(
    "SEARCH_RESULTS",
    matches.length
  );

  res.json(matches);
}
export async function getStandings(
  req: Request,
  res: Response
): Promise<void> {

  const competitionId = Number(req.query.competitionId);

  if (!Number.isInteger(competitionId) || competitionId <= 0) {
    sendValidationError(
      res,
      "Indique uma competição válida."
    );
    return;
  }

  const standings =
    await repository.standingsByCompetition(
      competitionId
    );

  if (standings.length === 0) {
    res.json({
      standings: [],
      hasPlayedMatches: false,
      message:
        "Ainda não existem jogos concluídos nesta competição."
    });

    return;
  }

  res.json({
    standings,
    hasPlayedMatches: true
  });
}


export async function getFpfCompetitions(req: Request, res: Response): Promise<void> {
  const parsed = fpfCompetitionsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendValidationError(res, "Os identificadores da associação e época devem ser números positivos.");
    return;
  }
  try {
    const competitions = await listFpfCompetitions(parsed.data.associationId, parsed.data.seasonId);
    res.json(competitions);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível consultar a FPF.";
    res.status(502).json({ message });
  }
}

export async function getConflicts(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const conflicts =
      await repository.listConflicts();

    res.json(conflicts);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível consultar os conflitos.";

    res.status(500).json({ message });
  }
}
export async function getConflictDetails(
  req: Request,
  res: Response
): Promise<void> {

  const matchId = Number(req.params.matchId);

  if (!Number.isInteger(matchId)) {
    res.status(400).json({
      message: "MatchId inválido."
    });
    return;
  }

  const details =
    await repository.getConflictDetails(
      matchId
    );

  if (!details) {
    res.status(404).json({
      message: "Jogo não encontrado."
    });
    return;
  }

  res.json(details);
}
export async function syncFpf(
  req: Request,
  res: Response
): Promise<void> {
  const parsed = fpfSyncSchema.safeParse(req.body);

  if (!parsed.success) {
    sendValidationError(
      res,
      "Selecione uma competição válida da FPF."
    );
    return;
  }

  try {
    const {
      competition,
      matches,
      skipped
    } = await fetchFpfCompetitionMatches(
      parsed.data
    );

    const saved =
      await repository.syncFpfResults(
        parsed.data.associationId,
        competition,
        matches
      );

await rebuildStandings();
    res.json({
      ...saved,
      competitionName: competition.name,
      season: competition.season,
      skipped,
      sourceUrl: competition.detailsUrl
    });

  } catch (error) {
  console.error(
  "FPF_SYNC_ERROR",
  error instanceof Error ? error.stack : error
);

  const message =
    error instanceof Error
      ? error.stack ?? error.message
      : "Não foi possível sincronizar os resultados da FPF.";

  res.status(502).json({ message });
}
}

export async function syncAfvr(
  req: Request,
  res: Response
): Promise<void> {

  const parsed = fpfSyncSchema.safeParse(
    req.body
  );

  if (!parsed.success) {
    sendValidationError(
      res,
      "Selecione uma competição válida."
    );
    return;
  }

  try {

    const { competition } =
      await fetchFpfCompetitionMatches(
        parsed.data
      );

    const matches =
      await fetchAfvrResults(
        parsed.data
      );

    const saved =
      await repository.syncAfvrResults(
        parsed.data.associationId,
        competition,
        matches
      );

    res.json({
      ...saved,
      competitionName: competition.name,
      season: competition.season
    });

  } catch (error) {

    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível sincronizar a AFVR.";

    res.status(502).json({
      message
    });
  }
}

export async function getFpfBulkSyncStatus(
  _req: Request,
  res: Response
): Promise<void> {
  res.json(
    getBulkSyncStatus()
  );
}
export async function getFpfSyncHistory(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const history =
      await listRecentSyncRuns("fpf", 20);

    res.json(history);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível consultar o histórico de sincronizações.";

    res.status(500).json({
      message
    });
  }
}
export async function startFpfBulkSync(
  req: Request,
  res: Response
): Promise<void> {
  const parsed =
    fpfCompetitionsQuerySchema.safeParse(
      req.body
    );

  if (!parsed.success) {
    sendValidationError(
      res,
      "Os identificadores da associação e época devem ser números positivos."
    );
    return;
  }

  if (
    getBulkSyncStatus().state === "running"
  ) {
    res.status(409).json({
      message:
        "Já existe uma sincronização FPF em curso."
    });
    return;
  }

  const {
    associationId,
    seasonId
  } = parsed.data;

  void runFpfBulkSync(
    associationId,
    seasonId
  ).catch(error => {
    console.error(
      "FPF_BULK_SYNC_ERROR",
      error instanceof Error
        ? error.stack
        : error
    );
  });

  res.status(202).json(
    getBulkSyncStatus()
  );
}
export async function saveManual(req: Request, res: Response): Promise<void> {
  const parsed = manualResultSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error.issues[0]?.message ?? "Preencha corretamente os dados do jogo.");
    return;
  }
  try {
    const saved = await repository.saveManualResults({
      competitionId: parsed.data.competitionId,
      matches: [parsed.data.match]
    });

    await rebuildStandings();

    res.status(201).json(saved[0]);

  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível guardar o resultado.";
    res.status(message.includes("não existe") ? 404 : 500).json({ message });
  }
}

export async function uploadManual(req: Request, res: Response): Promise<void> {
  const parsed = resultUploadSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error.issues[0]?.message ?? "O ficheiro contém linhas inválidas.");
    return;
  }
  try {
    const saved = await repository.saveManualResults(parsed.data);

    await rebuildStandings();

    res.status(201).json({
      saved: saved.length,
      matches: saved
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível importar os resultados.";
    res.status(message.includes("não existe") ? 404 : 500).json({ message });
  }
}

export async function saveExternalSource(
  req: Request,
  res: Response
): Promise<void> {
  const parsed =
    externalResultSourceSchema.safeParse(req.body);

  if (!parsed.success) {
    sendValidationError(
      res,
      parsed.error.issues[0]?.message ??
        "Preencha corretamente os dados da fonte."
    );
    return;
  }

  try {
    const saved =
      await repository.saveExternalResultSource(
        parsed.data
      );

    if (parsed.data.verified) {
      await rebuildStandings();
    }

    res.status(201).json(saved);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível guardar a fonte externa.";

    res
      .status(message.includes("não existe") ? 404 : 500)
      .json({ message });
  }
}

export async function getPublicSyncStatus(
  _req: Request,
  res: Response
): Promise<void> {
  const status =
    await syncStatusRepository.getSyncStatus(
      "fpf"
    );

  if (!status) {
    res.json({
      source: "fpf",
      lastSuccessAt: null
    });
    return;
  }

  res.json({
    source: status.source,
    lastSuccessAt: status.lastSuccessAt,
    competitionsSynced:
      status.competitionsSynced,
    matchesSaved:
      status.matchesSaved,
    failed: status.failed
  });
}
export async function getDashboard(
  _req: Request,
  res: Response
): Promise<void> {

  const matches =
    await repository.getDashboardSummary();

  const now = new Date();
const playedKeys = new Set(
  matches
    .filter(
      m =>
        m.status === "played" &&
        m.home_score !== null &&
        m.away_score !== null
    )
    .map(
      m =>
        `${m.competition_id}|${m.home_team}|${m.away_team}|${new Date(m.played_at).toISOString().slice(0, 10)}`
    )
);

const nextMatches =
  matches
    .filter(match => {
      const key =
        `${match.competition_id}|${match.home_team}|${match.away_team}|${new Date(match.played_at).toISOString().slice(0, 10)}`;

      return (
        match.status === "scheduled" &&
        !playedKeys.has(key) &&
        new Date(match.played_at) >= now &&
        match.home_team &&
        match.home_team !== "(Não iniciado)" &&
        match.away_team &&
        match.away_team !== "(Não iniciado)"
      );
    })
    .sort(
      (a, b) =>
        new Date(a.played_at).getTime() -
        new Date(b.played_at).getTime()
    )
    .slice(0, 5);
const scheduledMatches =
  matches.filter(
    match => match.status === "scheduled"
  ).length;
const lastResults =
  matches
    .filter(
      m =>
        m.status === "played" &&
        m.home_score !== null &&
        m.away_score !== null
    )
    .sort(
      (a, b) =>
        new Date(b.played_at).getTime() -
        new Date(a.played_at).getTime()
    )
    .slice(0, 7);
  const fpfMatches =
  matches.filter(
    match => match.source === "fpf"
  ).length;

const manualMatches =
  matches.filter(
    match => match.source === "manual"
  ).length;

const conflicts =
  matches.filter(
    match => match.conflict_detected
  ).length;

res.json({
  totalMatches: matches.length,
  fpfMatches,
  manualMatches,
  conflicts,
  scheduledMatches,
  nextMatches,
  lastResults
});
}