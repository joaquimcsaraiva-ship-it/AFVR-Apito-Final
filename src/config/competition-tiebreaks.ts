export type TiebreakCriterion =
  | "head_to_head_points"
  | "head_to_head_goal_difference"
  | "goal_difference"
  | "wins"
  | "goals_for"
  | "fewest_goals_against"
  | "fewest_losses"
  | "fewest_red_cards"
  | "fewest_yellow_cards";

export type TiebreakPolicyKey =
  | "head_to_head_standard"
  | "head_to_head_extended"
  | "overall_statistics"
  | "overall_extended";

export interface TiebreakPolicy {
  key: TiebreakPolicyKey;
  criteria: TiebreakCriterion[];
}

export const TIEBREAK_POLICIES: Record<
  TiebreakPolicyKey,
  TiebreakPolicy
> = {
  head_to_head_standard: {
    key: "head_to_head_standard",
    criteria: [
      "head_to_head_points",
      "head_to_head_goal_difference",
      "goal_difference",
      "wins",
      "goals_for",
      "fewest_goals_against"
    ]
  },

  head_to_head_extended: {
    key: "head_to_head_extended",
    criteria: [
      "head_to_head_points",
      "head_to_head_goal_difference",
      "goal_difference",
      "wins",
      "goals_for",
      "fewest_goals_against",
      "fewest_losses",
      "fewest_red_cards",
      "fewest_yellow_cards"
    ]
  },

  overall_statistics: {
    key: "overall_statistics",
    criteria: [
      "goal_difference",
      "wins",
      "goals_for",
      "fewest_goals_against"
    ]
  },

  overall_extended: {
    key: "overall_extended",
    criteria: [
      "goal_difference",
      "wins",
      "goals_for",
      "fewest_goals_against",
      "fewest_losses",
      "fewest_red_cards",
      "fewest_yellow_cards"
    ]
  }
};
export type CompetitionPhaseKey =
  | "single_phase"
  | "phase_1"
  | "phase_2"
  | "gold"
  | "silver"
  | "bronze"
  | "playoff";

export type TiebreakVerificationStatus =
  | "verified"
  | "pending";

export interface CompetitionTiebreakConfig {
  competitionId: number;
  phaseKey: CompetitionPhaseKey;
  policyKey: TiebreakPolicyKey | null;
  verificationStatus: TiebreakVerificationStatus;

  /**
   * Identifica a origem regulamentar da configuração.
   * Não é utilizada para ordenar classificações.
   */
  sourceNote: string;

  notes?: string;
}

export const COMPETITION_TIEBREAK_CONFIGS:
  CompetitionTiebreakConfig[] = [
    {
      competitionId: 6,
      phaseKey: "single_phase",
      policyKey: "head_to_head_standard",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Divisao de Honra."
    },

    {
      competitionId: 7,
      phaseKey: "phase_1",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores A."
    },
    {
      competitionId: 7,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores A."
    },
    {
      competitionId: 7,
      phaseKey: "silver",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores A."
    },

    {
      competitionId: 8,
      phaseKey: "phase_1",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores B."
    },
    {
      competitionId: 8,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores B."
    },
    {
      competitionId: 8,
      phaseKey: "silver",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores B."
    },

    {
      competitionId: 9,
      phaseKey: "phase_1",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores C."
    },
    {
      competitionId: 9,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores C."
    },
    {
      competitionId: 9,
      phaseKey: "silver",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores C.",
      notes:
        "Aplicavel apenas a fase classificativa da Liga de Prata."
    },

    {
      competitionId: 10,
      phaseKey: "phase_1",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores D Sub-12."
    },
    {
      competitionId: 10,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores D Sub-12."
    },
    {
      competitionId: 10,
      phaseKey: "silver",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores D Sub-12."
    },
    {
      competitionId: 10,
      phaseKey: "bronze",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores D Sub-12."
    },

    {
      competitionId: 11,
      phaseKey: "phase_1",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores D Sub-13."
    },
    {
      competitionId: 11,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores D Sub-13."
    },
    {
      competitionId: 11,
      phaseKey: "silver",
      policyKey: "overall_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futebol Juniores D Sub-13."
    },

    {
      competitionId: 12,
      phaseKey: "single_phase",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores A."
    },

    {
      competitionId: 13,
      phaseKey: "phase_1",
      policyKey: "overall_statistics",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores B."
    },
    {
      competitionId: 13,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "pending",
      sourceNote:
        "Mapeamento pendente de confirmacao especifica da designacao da segunda fase.",
      notes:
        "Nao ativar enquanto a correspondencia entre phaseKey e fase oficial nao estiver confirmada."
    },
    {
      competitionId: 13,
      phaseKey: "playoff",
      policyKey: null,
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores B.",
      notes:
        "Play-Off nao usa classificacao tradicional por pontos."
    },

    {
      competitionId: 14,
      phaseKey: "phase_1",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores C."
    },
    {
      competitionId: 14,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores C."
    },
    {
      competitionId: 14,
      phaseKey: "silver",
      policyKey: "overall_statistics",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores C."
    },

    {
      competitionId: 15,
      phaseKey: "phase_1",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores D."
    },
    {
      competitionId: 15,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores D."
    },
    {
      competitionId: 15,
      phaseKey: "silver",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Juniores D."
    },

    {
      competitionId: 16,
      phaseKey: "phase_1",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Senior Feminino."
    },
    {
      competitionId: 16,
      phaseKey: "playoff",
      policyKey: null,
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Senior Feminino.",
      notes:
        "Play-Off nao usa classificacao tradicional por pontos."
    },

    {
      competitionId: 17,
      phaseKey: "phase_1",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Senior Masculino."
    },
    {
      competitionId: 17,
      phaseKey: "gold",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Senior Masculino."
    },
    {
      competitionId: 17,
      phaseKey: "silver",
      policyKey: "head_to_head_extended",
      verificationStatus: "verified",
      sourceNote:
        "Formato oficial AFVR 2026/2027 - Futsal Senior Masculino."
    }
  ];

export function getCompetitionTiebreakConfig(
  competitionId: number,
  phaseKey: CompetitionPhaseKey
): CompetitionTiebreakConfig | null {
  return (
    COMPETITION_TIEBREAK_CONFIGS.find(
      (config) =>
        config.competitionId === competitionId &&
        config.phaseKey === phaseKey
    ) ?? null
  );
}