const mockQuery = jest.fn();
const mockRelease = jest.fn();
const mockConnect = jest.fn();
const mockPoolEnd = jest.fn();

const mockGetMatchSources = jest.fn();
const mockResolveMatch = jest.fn();

jest.mock("../../src/config/database", () => ({
  __esModule: true,
  default: {
    connect: mockConnect,
    end: mockPoolEnd
  }
}));

jest.mock(
  "../../src/repositories/match-source.repository",
  () => ({
    getMatchSources: mockGetMatchSources
  })
);

jest.mock(
  "../../src/services/conflict-resolution.service",
  () => ({
    resolveMatch: mockResolveMatch
  })
);
import {
  auditConflicts
} from "../../src/scripts/audit-conflicts";
describe("audit-conflicts", () => {
  let consoleLogSpy: jest.SpyInstance;

  afterEach(() => {
    consoleLogSpy?.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();

    consoleLogSpy = jest
      .spyOn(console, "log")
      .mockImplementation(() => {});


    mockConnect.mockResolvedValue({
      query: mockQuery,
      release: mockRelease
    });

    mockPoolEnd.mockResolvedValue(undefined);
    mockRelease.mockReturnValue(undefined);

    mockGetMatchSources.mockResolvedValue([]);
    mockResolveMatch.mockResolvedValue(null);
    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("FROM matches")) {
        return {
          rows: [{
            id: 110981,
            competition_id: 6,
            home_team: "Atei Fc",
            away_team: "Sc Régua",
            played_at: new Date("2026-12-13T15:00:00Z"),
            home_score: 2,
            away_score: 3,
            official_source: null,
            verification_status: "conflict",
            conflict_reasons: []
          }]
        };
      }

      return { rows: [], rowCount: 0 };
    });
  });
  test("nao considera resolvido um conflito sem resolucao", async () => {
    await auditConflicts();
    expect(consoleLogSpy)
      .toHaveBeenCalledWith(
        "CONFLICT_RECONCILIATION_FINISH",
        expect.objectContaining({
          wouldResolve: 0,
          wouldRemain: 1
        })
      );

    expect(mockResolveMatch)
      .toHaveBeenCalledWith(
        110981,
        expect.anything()
      );

    expect(mockQuery)
      .not.toHaveBeenCalledWith(
        expect.stringContaining(
          "verification_status = 'official'"
        ),
        expect.anything()
      );
  });
  test("nao considera oficial uma resolucao apenas manual", async () => {
    mockResolveMatch.mockResolvedValue({
      conflictDetected: false,
      officialSource: "manual",
      homeScore: 2,
      awayScore: 3,
      reasons: []
    });

    await auditConflicts();

    expect(consoleLogSpy)
      .toHaveBeenCalledWith(
        "CONFLICT_RECONCILIATION_FINISH",
        expect.objectContaining({
          wouldResolve: 0,
          wouldRemain: 1
        })
      );

    expect(mockQuery)
      .not.toHaveBeenCalledWith(
        expect.stringContaining(
          "verification_status = 'official'"
        ),
        expect.anything()
      );
  });
  test("aceita uma resolucao valida da FPF", async () => {
    mockResolveMatch.mockResolvedValue({
      conflictDetected: false,
      officialSource: "fpf",
      homeScore: 2,
      awayScore: 3,
      reasons: []
    });

    await auditConflicts();

    expect(consoleLogSpy)
      .toHaveBeenCalledWith(
        "CONFLICT_RECONCILIATION_FINISH",
        expect.objectContaining({
          wouldResolve: 1,
          wouldRemain: 0
        })
      );

    expect(mockQuery)
      .not.toHaveBeenCalledWith(
        expect.stringContaining(
          "verification_status = 'official'"
        ),
        expect.anything()
      );
  });
  test("nao aplica resolucao apenas manual", async () => {
    mockResolveMatch.mockResolvedValue({
      conflictDetected: false,
      officialSource: "manual",
      homeScore: 2,
      awayScore: 3,
      reasons: []
    });

    await auditConflicts(true);

    expect(consoleLogSpy).toHaveBeenCalledWith(
      "CONFLICT_RECONCILIATION_FINISH",
      expect.objectContaining({
        mode: "apply",
        resolved: 0,
        remaining: 1
      })
    );

    expect(mockQuery).not.toHaveBeenCalledWith(
      expect.stringContaining(
        "verification_status = 'official'"
      ),
      expect.anything()
    );

    expect(mockQuery).toHaveBeenCalledWith("COMMIT");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });
  test("aplica uma resolucao oficial valida da FPF", async () => {
    mockResolveMatch.mockResolvedValue({
      conflictDetected: false,
      officialSource: "fpf",
      homeScore: 2,
      awayScore: 3,
      reasons: []
    });

    await auditConflicts(true);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining(
        "verification_status = 'official'"
      ),
      [110981, "fpf", 2, 3]
    );

    expect(consoleLogSpy).toHaveBeenCalledWith(
      "CONFLICT_RECONCILIATION_FINISH",
      expect.objectContaining({
        mode: "apply",
        resolved: 1,
        remaining: 0
      })
    );

    expect(mockQuery).toHaveBeenCalledWith("COMMIT");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });
});
