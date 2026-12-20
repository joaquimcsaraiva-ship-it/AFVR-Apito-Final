import {
  resolveCompetitionTiebreakPolicy
} from "../src/services/competition-tiebreak-policy.service";

describe(
  "competition-tiebreak-policy.service",
  () => {
    it(
      "resolve uma politica verificada de fase unica",
      () => {
        const result =
          resolveCompetitionTiebreakPolicy(
            6,
            null
          );

        expect(result).toMatchObject({
          status: "resolved",
          phase: {
            phaseKey: "single_phase"
          },
          config: {
            competitionId: 6,
            policyKey:
              "head_to_head_standard",
            verificationStatus:
              "verified"
          },
          policy: {
            key:
              "head_to_head_standard"
          }
        });
      }
    );

    it(
      "resolve phase_1 a partir de uma zona conhecida",
      () => {
        const result =
          resolveCompetitionTiebreakPolicy(
            10,
            "Zona Norte"
          );

        expect(result).toMatchObject({
          status: "resolved",
          phase: {
            phaseKey: "phase_1"
          },
          policy: {
            key:
              "head_to_head_extended"
          }
        });
      }
    );

    it(
      "resolve Liga de Ouro explicitamente",
      () => {
        const result =
          resolveCompetitionTiebreakPolicy(
            10,
            "Liga de Ouro"
          );

        expect(result).toMatchObject({
          status: "resolved",
          phase: {
            phaseKey: "gold",
            confidence: "explicit"
          },
          policy: {
            key:
              "head_to_head_extended"
          }
        });
      }
    );

    it(
      "nao resolve politica quando a fase e desconhecida",
      () => {
        const result =
          resolveCompetitionTiebreakPolicy(
            7,
            null
          );

        expect(result).toMatchObject({
          status: "unknown_phase",
          policy: null,
          config: null
        });
      }
    );

    it(
      "nao utiliza uma configuracao pending",
      () => {
        const result =
          resolveCompetitionTiebreakPolicy(
            13,
            "Liga de Ouro"
          );

        expect(result).toMatchObject({
          status:
            "pending_verification",
          phase: {
            phaseKey: "gold"
          },
          config: {
            competitionId: 13,
            verificationStatus:
              "pending"
          },
          policy: null
        });
      }
    );

    it(
      "reconhece playoff sem politica de pontos",
      () => {
        const result =
          resolveCompetitionTiebreakPolicy(
            16,
            "Play-Off"
          );

        expect(result).toMatchObject({
          status: "no_points_policy",
          phase: {
            phaseKey: "playoff"
          },
          config: {
            competitionId: 16,
            policyKey: null,
            verificationStatus:
              "verified"
          },
          policy: null
        });
      }
    );

    it(
      "nao aplica configuracao de outra competicao",
      () => {
        const result =
          resolveCompetitionTiebreakPolicy(
            7,
            "Liga de Bronze"
          );

        expect(result).toMatchObject({
          status: "missing_config",
          phase: {
            phaseKey: "bronze"
          },
          config: null,
          policy: null
        });
      }
    );
  it("nao aplica politica nao verificada a segunda fase da competicao 13", () => {
    const result = resolveCompetitionTiebreakPolicy(
      13,
      null,
      "2.ª Fase"
    );

    expect(result.phase.phaseKey).toBe("phase_2");
    expect(result.phase.confidence).toBe("explicit");
    expect(result.status).toBe("missing_config");
    expect(result.config).toBeNull();
    expect(result.policy).toBeNull();
  });
  }
);
