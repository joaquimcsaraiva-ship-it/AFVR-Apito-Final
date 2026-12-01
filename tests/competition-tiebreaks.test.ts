import {
  COMPETITION_TIEBREAK_CONFIGS,
  TIEBREAK_POLICIES,
  getCompetitionTiebreakConfig
} from "../src/config/competition-tiebreaks";

describe("competition-tiebreaks", () => {
  it("nao tem combinacoes competitionId + phaseKey duplicadas", () => {
    const keys = COMPETITION_TIEBREAK_CONFIGS.map(
      (config) =>
        `${config.competitionId}:${config.phaseKey}`
    );

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("todas as policyKey nao nulas existem", () => {
    for (const config of COMPETITION_TIEBREAK_CONFIGS) {
      if (config.policyKey === null) {
        continue;
      }

      expect(
        TIEBREAK_POLICIES[config.policyKey]
      ).toBeDefined();
    }
  });

  it("configuracoes verificadas identificam a fonte", () => {
    for (const config of COMPETITION_TIEBREAK_CONFIGS) {
      if (config.verificationStatus !== "verified") {
        continue;
      }

      expect(config.sourceNote.trim().length)
        .toBeGreaterThan(0);
    }
  });

  it("playoffs verificados nao usam classificacao por pontos", () => {
    const verifiedPlayoffs =
      COMPETITION_TIEBREAK_CONFIGS.filter(
        (config) =>
          config.phaseKey === "playoff" &&
          config.verificationStatus === "verified"
      );

    expect(verifiedPlayoffs.length).toBeGreaterThan(0);

    for (const config of verifiedPlayoffs) {
      expect(config.policyKey).toBeNull();
    }
  });

  it("devolve a configuracao pelo id e fase", () => {
    const config =
      getCompetitionTiebreakConfig(
        6,
        "single_phase"
      );

    expect(config).toMatchObject({
      competitionId: 6,
      phaseKey: "single_phase",
      policyKey: "head_to_head_standard",
      verificationStatus: "verified"
    });
  });

  it("devolve null para configuracao inexistente", () => {
    expect(
      getCompetitionTiebreakConfig(
        999,
        "single_phase"
      )
    ).toBeNull();
  });
});