import type {
  CompetitionPhaseKey
} from "../config/competition-tiebreaks";

export type ResolvedCompetitionPhase =
  | CompetitionPhaseKey
  | "unknown";

export type PhaseResolutionConfidence =
  | "explicit"
  | "mapped"
  | "unknown";

export interface CompetitionPhaseResolution {
  competitionId: number;
  phaseKey: ResolvedCompetitionPhase;
  confidence: PhaseResolutionConfidence;
  evidence: string;
}

const SINGLE_PHASE_COMPETITIONS =
  new Set<number>([6, 12]);

const PHASE_ONE_GROUP_COMPETITIONS =
  new Set<number>([
    10,
    14,
    15,
    17
  ]);

function normalizeLabel(
  value: string | null
): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function resolveCompetitionPhase(
  competitionId: number,
  groupName: string | null,
  phaseName: string | null = null
): CompetitionPhaseResolution {
  const normalizedGroup =
    normalizeLabel(groupName);


  const normalizedPhase =
    normalizeLabel(phaseName);

  if (
    normalizedPhase === "1.ª fase" ||
    normalizedPhase === "1ª fase"
  ) {
    return {
      competitionId,
      phaseKey: "phase_1",
      confidence: "explicit",
      evidence: phaseName ?? "1.ª Fase"
    };
  }
  if (
    normalizedPhase === "2.ª fase" ||
    normalizedPhase === "2ª fase"
  ) {
    return {
      competitionId,
      phaseKey: "phase_2",
      confidence: "explicit",
      evidence: phaseName ?? "2.ª Fase"
    };
  }
  if (
    normalizedGroup.includes("liga de ouro")
  ) {
    return {
      competitionId,
      phaseKey: "gold",
      confidence: "explicit",
      evidence: groupName ?? "Liga de Ouro"
    };
  }

  if (
    normalizedGroup.includes("liga de prata")
  ) {
    return {
      competitionId,
      phaseKey: "silver",
      confidence: "explicit",
      evidence: groupName ?? "Liga de Prata"
    };
  }

  if (
    normalizedGroup.includes("liga de bronze")
  ) {
    return {
      competitionId,
      phaseKey: "bronze",
      confidence: "explicit",
      evidence: groupName ?? "Liga de Bronze"
    };
  }

  if (
    normalizedGroup.includes("play-off") ||
    normalizedGroup.includes("playoff")
  ) {
    return {
      competitionId,
      phaseKey: "playoff",
      confidence: "explicit",
      evidence: groupName ?? "Play-Off"
    };
  }

  if (
    SINGLE_PHASE_COMPETITIONS.has(
      competitionId
    )
  ) {
    return {
      competitionId,
      phaseKey: "single_phase",
      confidence: "mapped",
      evidence:
        "Competicao confirmada como fase unica."
    };
  }

  if (
    PHASE_ONE_GROUP_COMPETITIONS.has(
      competitionId
    ) &&
    (
      normalizedGroup.startsWith("zona ") ||
      normalizedGroup.startsWith("serie ")
    )
  ) {
    return {
      competitionId,
      phaseKey: "phase_1",
      confidence: "mapped",
      evidence:
        groupName ??
        "Grupo inicial confirmado."
    };
  }

  return {
    competitionId,
    phaseKey: "unknown",
    confidence: "unknown",
    evidence:
      groupName
        ? `Designacao nao reconhecida: ${groupName}`
        : "Sem grupo ou fase explicita."
  };
}