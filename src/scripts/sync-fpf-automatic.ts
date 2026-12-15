import "dotenv/config";

import {
  runFpfBulkSync
} from "../services/fpf-bulk-sync.service";
import {
  evaluateFpfSyncSchedule
} from "../services/fpf-sync-schedule.service";
import {
  recordFinishedSyncRun
} from "../repositories/sync-run-history.repository";

function readPositiveInteger(
  name: string,
  fallback: number
): number {
  const rawValue =
    process.env[name]?.trim();

  if (!rawValue) {
    return fallback;
  }

  const value =
    Number(rawValue);

  if (
    !Number.isInteger(value) ||
    value <= 0
  ) {
    throw new Error(
      `${name} deve ser um número inteiro positivo.`
    );
  }

  return value;
}

const ASSOCIATION_ID =
  readPositiveInteger(
    "FPF_ASSOCIATION_ID",
    236
  );

const SEASON_ID =
  readPositiveInteger(
    "FPF_SEASON_ID",
    106
  );
const DRY_RUN =
  process.argv.includes("--dry-run");
export async function main(): Promise<void> {
  const startedAt = new Date();

  console.log(
    "FPF_AUTOMATIC_SYNC_START",
    {
      startedAt: startedAt.toISOString(),
      associationId: ASSOCIATION_ID,
      seasonId: SEASON_ID
    }
  );
  if (DRY_RUN) {
    console.log(
      "FPF_AUTOMATIC_SYNC_DRY_RUN",
      {
        associationId: ASSOCIATION_ID,
        seasonId: SEASON_ID,
        message:
          "Configuração validada. Nenhuma sincronização foi executada."
      }
    );

    return;
  }
  const scheduleDecision =
    evaluateFpfSyncSchedule(startedAt);

  console.log(
    "FPF_AUTOMATIC_SYNC_SCHEDULE",
    {
      allowed: scheduleDecision.allowed,
      reason: scheduleDecision.reason,
      weekday:
        scheduleDecision.localTime.weekday,
      hour:
        scheduleDecision.localTime.hour,
      minute:
        scheduleDecision.localTime.minute,
      timeZone: "Europe/Lisbon"
    }
  );

  if (!scheduleDecision.allowed) {
    await recordFinishedSyncRun(
      "fpf",
      "skipped",
      scheduleDecision.reason
    );

    console.log(
      "FPF_AUTOMATIC_SYNC_SKIPPED",
      {
        reason: scheduleDecision.reason,
        timeZone: "Europe/Lisbon"
      }
    );

    return;
  }

  try {

    const result =
      await runFpfBulkSync(
        ASSOCIATION_ID,
        SEASON_ID
      );

    const finishedAt = new Date();

    console.log(
      "FPF_AUTOMATIC_SYNC_FINISH",
      {
        finishedAt: finishedAt.toISOString(),
        state: result.state,
        total: result.total,
        completed: result.completed,
        competitionsSynced:
          result.competitionsSynced,
        matchesSaved: result.matchesSaved,
        failed: result.failed,
        errors: result.errors
      }
    );

    if (result.state !== "completed") {
      process.exitCode = 1;
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erro desconhecido.";

    const blocked =
      message ===
      "Já existe uma sincronização FPF em curso noutro processo." ||
      message ===
      "Já existe uma sincronização FPF em curso.";

    if (blocked) {
      await recordFinishedSyncRun(
        "fpf",
        "blocked",
        message
      );
    }

    console.error(
      "FPF_AUTOMATIC_SYNC_ERROR",
      error instanceof Error
        ? error.stack ?? error.message
        : error
    );

    process.exitCode = 1;
  }
}

if (require.main === module) {
  void main();
}