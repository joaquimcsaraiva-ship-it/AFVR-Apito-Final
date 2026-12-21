import * as repository
  from "../repositories/result.repository";
import * as syncStatusRepository
  from "../repositories/sync-status.repository";
import {
  startSyncRun,
  finishSyncRun
} from "../repositories/sync-run-history.repository";
import {
  tryAcquireFpfSyncLock
} from "../repositories/fpf-sync-lock.repository";
import {
  fetchFpfMatchesForCompetition,
  listFpfCompetitions
} from "./fpf.service";
import {
  syncFpfMatchDetailsBulk
} from "./fpf-match-detail-bulk-sync.service";
import {
  rebuildStandings
} from "./standings.service";
import {
  auditStandings
} from "../scripts/audit-standings";
export interface FpfBulkSyncStatus {
  state: "idle" | "running" | "completed" | "failed";
  associationId?: number;
  seasonId?: number;
  total: number;
  completed: number;
  competitionsSynced: number;
  matchesSaved: number;
  failed: number;
  matchDetailsFailed: number;
  matchDetailErrors: string[];
  currentCompetition?: string;
  errors: string[];
}

let fpfBulkSync: FpfBulkSyncStatus = {
  state: "idle",
  total: 0,
  completed: 0,
  competitionsSynced: 0,
  matchesSaved: 0,
  failed: 0,
  matchDetailsFailed: 0,
  matchDetailErrors: [],
  errors: []
};

export function getFpfBulkSyncStatus(): FpfBulkSyncStatus {
  return fpfBulkSync;
}

export async function runFpfBulkSync(
  associationId: number,
  seasonId: number
): Promise<FpfBulkSyncStatus> {
  if (fpfBulkSync.state === "running") {
    throw new Error(
      "Já existe uma sincronização FPF em curso."
    );
  }

  const syncLock =
    await tryAcquireFpfSyncLock();

  if (!syncLock) {
    throw new Error(
      "Já existe uma sincronização FPF em curso noutro processo."
    );
  }

  let syncRunId: number | null = null;
  let syncRunStarted = false;
  let syncRunFinishAttempted = false;

  try {
    const syncRun = await startSyncRun("fpf");
    syncRunId = syncRun.id;
    syncRunStarted = true;

    const competitions =
    await listFpfCompetitions(
      associationId,
      seasonId
    );

  fpfBulkSync = {
    state: "running",
    associationId,
    seasonId,
    total: competitions.length,
    completed: 0,
    competitionsSynced: 0,
    matchesSaved: 0,
    failed: 0,
    matchDetailsFailed: 0,
    matchDetailErrors: [],
    errors: []
  };

  const matchDetailBudget = {
    remaining: 10
  };
  try {
    for (const competition of competitions) {
      fpfBulkSync.currentCompetition =
        competition.name;

      try {
        const result =
          await fetchFpfMatchesForCompetition(
            competition
          );

        const saved =
          await repository.syncFpfResults(
            associationId,
            competition,
            result.matches
          );

        try {
          const detailSummary =
            await syncFpfMatchDetailsBulk(
              result.matches,
              matchDetailBudget
            );
          fpfBulkSync.matchDetailsFailed += detailSummary.failed;

          for (const failure of detailSummary.failures) {
            fpfBulkSync.matchDetailErrors.push(
              `${failure.fpfMatchId}: ${failure.message}`
            );
          }

          console.log(
            "FPF_MATCH_DETAILS_SYNC_SUMMARY",
            {
              competition: competition.name,
              total: detailSummary.total,
              persisted: detailSummary.persisted,
              skipped: detailSummary.skipped,
              skippedIneligible: detailSummary.skippedIneligible,
              skippedByBudget: detailSummary.skippedByBudget,
              skippedBySync: detailSummary.skippedBySync,
              failed: detailSummary.failed,
              remainingBudget: matchDetailBudget.remaining
            }
          );
        } catch (error) {
          const detailMessage =
            error instanceof Error
              ? error.message
              : "Erro desconhecido nas fichas detalhadas.";

          console.error(
            "FPF_MATCH_DETAILS_SYNC_ERROR",
            {
              competition:
                competition.name,
              message: detailMessage
            }
          );
        }

        fpfBulkSync.competitionsSynced++;

        fpfBulkSync.matchesSaved += saved.saved;

        if (result.skipped) {
          fpfBulkSync.errors.push(
            `${competition.name}: ${result.skipped} jogos não foram interpretados.`
          );
        }
      } catch (error) {
        fpfBulkSync.failed++;

        const message =
          error instanceof Error
            ? error.message
            : "Erro desconhecido.";

        fpfBulkSync.errors.push(
          `${competition.name}: ${message}`
        );
      } finally {
        fpfBulkSync.completed++;
      }
    }

    await rebuildStandings();

    const standingsAudit =
      await auditStandings();

    console.log(
      "FPF_STANDINGS_AUDIT",
      {
        leagues: standingsAudit.rows.length,
        divergentCompetitions:
          standingsAudit.divergentCompetitions.length,
        status:
          standingsAudit.divergentCompetitions.length === 0
            ? "passed"
            : "failed"
      }
    );

    if (
      standingsAudit.divergentCompetitions.length > 0
    ) {
      const divergentNames =
        standingsAudit.divergentCompetitions.map(
          (competition) =>
            `${competition.competition_id}: ` +
            competition.competition_name
        );

      throw new Error(
        "A auditoria das classificacoes encontrou " +
        `${standingsAudit.divergentCompetitions.length} ` +
        "competicao(oes) com divergencias: " +
        divergentNames.join("; ")
      );
    }

    if (
      fpfBulkSync.total > 0 &&
      fpfBulkSync.competitionsSynced === 0 &&
      fpfBulkSync.failed > 0
    ) {
      fpfBulkSync.state = "failed";
    } else {
      fpfBulkSync.state = "completed";
    }

    if (fpfBulkSync.state === "completed") {
      await syncStatusRepository.markSuccessfulSync(
        "fpf",
        fpfBulkSync.competitionsSynced,
        fpfBulkSync.matchesSaved,
        fpfBulkSync.failed
      );
    }

  } catch (error) {
    fpfBulkSync.state = "failed";

    fpfBulkSync.errors.push(
      error instanceof Error
        ? error.message
        : "Não foi possível sincronizar o catálogo FPF."
    );
  } finally {
    fpfBulkSync.currentCompetition =
      undefined;
  }

  if (
    syncRunId !== null &&
    syncRunStarted &&
    !syncRunFinishAttempted
  ) {
    syncRunFinishAttempted = true;

    await finishSyncRun(
      syncRunId,
      fpfBulkSync.state === "completed"
        ? "completed"
        : "failed",
      fpfBulkSync.competitionsSynced,
      fpfBulkSync.matchesSaved,
      fpfBulkSync.failed,
      fpfBulkSync.errors.length > 0
        ? fpfBulkSync.errors.join("; ")
        : null
    );
  }

  return fpfBulkSync;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro desconhecido na sincronizacao FPF.";
    fpfBulkSync = {
      state: "failed",
      associationId,
      seasonId,
      total: 0,
      completed: 0,
      competitionsSynced: 0,
      matchesSaved: 0,
      failed: 1,
      matchDetailsFailed: 0,
      matchDetailErrors: [],
      errors: [message]
    };

    if (
      syncRunId !== null &&
      syncRunStarted &&
      !syncRunFinishAttempted
    ) {
      syncRunFinishAttempted = true;

      await finishSyncRun(
        syncRunId,
        "failed",
        0,
        0,
        1,
        message
      );
    }

    throw error;
  } finally {
    await syncLock.release();
  }
}