import {
  getCompetitionTiebreakConfig,
  TIEBREAK_POLICIES,
  type CompetitionPhaseKey,
  type CompetitionTiebreakConfig,
  type TiebreakPolicy
} from "../config/competition-tiebreaks";

import {
  resolveCompetitionPhase,
  type CompetitionPhaseResolution
} from "./competition-phase.service";

export type TiebreakPolicyResolutionStatus =
  | "resolved"
  | "unknown_phase"
  | "missing_config"
  | "pending_verification"
  | "no_points_policy";

export interface CompetitionTiebreakPolicyResolution {
  competitionId: number;
  status: TiebreakPolicyResolutionStatus;
  phase: CompetitionPhaseResolution;
  config: CompetitionTiebreakConfig | null;
  policy: TiebreakPolicy | null;
  evidence: string;
}

export function resolveCompetitionTiebreakPolicy(
  competitionId: number,
  groupName: string | null,
  phaseName: string | null = null
): CompetitionTiebreakPolicyResolution {
  const phase =
    resolveCompetitionPhase(
      competitionId,
      groupName,
      phaseName
    );

  if (phase.phaseKey === "unknown") {
    return {
      competitionId,
      status: "unknown_phase",
      phase,
      config: null,
      policy: null,
      evidence:
        "A fase da competicao nao foi identificada com seguranca."
    };
  }

  const phaseKey =
    phase.phaseKey as CompetitionPhaseKey;

  const config =
    getCompetitionTiebreakConfig(
      competitionId,
      phaseKey
    );

  if (!config) {
    return {
      competitionId,
      status: "missing_config",
      phase,
      config: null,
      policy: null,
      evidence:
        "Nao existe configuracao de desempate para a competicao e fase."
    };
  }

  if (
    config.verificationStatus !== "verified"
  ) {
    return {
      competitionId,
      status: "pending_verification",
      phase,
      config,
      policy: null,
      evidence:
        "A configuracao existe, mas ainda nao esta verificada."
    };
  }

  if (config.policyKey === null) {
    return {
      competitionId,
      status: "no_points_policy",
      phase,
      config,
      policy: null,
      evidence:
        "A fase nao utiliza classificacao tradicional por pontos."
    };
  }

  return {
    competitionId,
    status: "resolved",
    phase,
    config,
    policy:
      TIEBREAK_POLICIES[
        config.policyKey
      ],
    evidence:
      config.sourceNote
  };
}