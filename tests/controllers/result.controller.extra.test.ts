jest.mock("../../src/services/standings.service", () => ({
  rebuildStandings: jest.fn().mockResolvedValue(undefined)
}));

jest.mock("../../src/services/fpf.service", () => ({
  listFpfCompetitions: jest.fn().mockResolvedValue([]),
  fetchFpfCompetitionMatches: jest.fn(),
  fetchFpfMatchesForCompetition: jest.fn().mockResolvedValue({
    matches: [],
    skipped: 0
  })
}));

jest.mock("../../src/repositories/result.repository", () => ({
  syncFpfResults: jest.fn().mockResolvedValue({
    saved: 0
  }),
  saveManualResults: jest.fn(),
  saveExternalResultSource: jest.fn(),
  listByCompetition: jest.fn(),
  standingsByCompetition: jest.fn(),
  listConflicts: jest.fn(),
  getConflictDetails: jest.fn()
}));
jest.mock(
  "../../src/repositories/sync-status.repository",
  () => ({
    getSyncStatus: jest.fn()
  })
);
jest.mock(
  "../../src/services/fpf-bulk-sync.service",
  () => ({
    getFpfBulkSyncStatus: jest.fn(() => ({
      state: "idle",
      total: 0,
      completed: 0,
      competitionsSynced: 0,
      matchesSaved: 0,
            failed: 0,
      matchDetailsFailed: 1,
      matchDetailErrors: [
        "2586317: Ficha FPF incompleta"
      ],
      errors: []
    })),
    runFpfBulkSync: jest.fn().mockResolvedValue({
      state: "completed",
      total: 0,
      completed: 0,
      competitionsSynced: 0,
      matchesSaved: 0,
      failed: 0,
      errors: []
    })
  })
);
import * as syncStatusRepository
  from "../../src/repositories/sync-status.repository";
import * as repository
  from "../../src/repositories/result.repository";

import { rebuildStandings }
  from "../../src/services/standings.service";
import * as controller from "../../src/controllers/result.controller";

describe("result.controller extra coverage", () => {
  test("getFpfBulkSyncStatus devolve estado", async () => {
    const json = jest.fn();

    const res = {
      json
    } as any;

    await controller.getFpfBulkSyncStatus(
      {} as any,
      res
    );

    expect(json).toHaveBeenCalledWith(
  expect.objectContaining({
    state: "idle",
    failed: 0,
    matchDetailsFailed: 1,
    matchDetailErrors: [
      "2586317: Ficha FPF incompleta"
    ]
  })
);
  });
  test("getPublicSyncStatus devolve a ultima sincronizacao FPF", async () => {
    const lastSuccessAt =
      new Date("2026-11-29T01:01:24.934Z");

        jest.mocked(
      syncStatusRepository.getSyncStatus
    ).mockResolvedValue({
      source: "fpf",
      lastSuccessAt,
      competitionsSynced: 32,
      matchesSaved: 2088,
      failed: 0,
      updatedAt: lastSuccessAt
    });

    const json = jest.fn();

    const res = {
      json
    } as any;

    await controller.getPublicSyncStatus(
      {} as any,
      res
    );

    expect(json).toHaveBeenCalledWith({
      source: "fpf",
      lastSuccessAt,
      competitionsSynced: 32,
      matchesSaved: 2088,
      failed: 0
    });
  });

  test("getPublicSyncStatus devolve null quando ainda nao existe sincronizacao", async () => {
        jest.mocked(
      syncStatusRepository.getSyncStatus
    ).mockResolvedValue(null);

    const json = jest.fn();

    const res = {
      json
    } as any;

    await controller.getPublicSyncStatus(
      {} as any,
      res
    );

    expect(json).toHaveBeenCalledWith({
      source: "fpf",
      lastSuccessAt: null
    });
  });

  test("syncFpf devolve 400 quando body é inválido", async () => {
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();

    const res = {
      status,
      json
    } as any;

    await controller.syncFpf(
      { body: {} } as any,
      res
    );

    expect(status).toHaveBeenCalledWith(400);
  });

  test("syncAfvr devolve 400 quando body é inválido", async () => {
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();

    const res = {
      status,
      json
    } as any;

    await controller.syncAfvr(
      { body: {} } as any,
      res
    );

    expect(status).toHaveBeenCalledWith(400);
  });

  test("startFpfBulkSync devolve 202", async () => {
  const status = jest.fn().mockReturnThis();
  const json = jest.fn();

  const res = {
    status,
    json
  } as any;

  await controller.startFpfBulkSync(
    {
      body: {}
    } as any,
    res
  );

  expect(status).toHaveBeenCalledWith(202);
  expect(json).toHaveBeenCalled();
});
  test("uploadManual devolve 400 quando body é inválido", async () => {
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();

    const res = {
      status,
      json
    } as any;

    await controller.uploadManual(
      { body: {} } as any,
      res
    );

    expect(status).toHaveBeenCalledWith(400);
  });
  test(
    "saveExternalSource devolve 400 quando body é inválido",
    async () => {
      const status = jest.fn().mockReturnThis();
      const json = jest.fn();

      const res = {
        status,
        json
      } as any;

      await controller.saveExternalSource(
        { body: {} } as any,
        res
      );

      expect(status).toHaveBeenCalledWith(400);
    }
  );
  test(
    "saveExternalSource nao recalcula classificacoes para fonte nao verificada",
    async () => {
      const status = jest.fn().mockReturnThis();
      const json = jest.fn();

      const savedMatch = {
        id: 123,
        homeTeam: "Equipa A",
        awayTeam: "Equipa B",
        homeScore: null,
        awayScore: null
      };

      jest.mocked(
        repository.saveExternalResultSource
      ).mockResolvedValue(savedMatch as any);

      jest.mocked(
        rebuildStandings
      ).mockClear();

      const res = {
        status,
        json
      } as any;

      await controller.saveExternalSource(
        {
          body: {
            matchId: 123,
            source: "facebook",
            sourceUrl: "https://www.facebook.com/example",
            homeScore: 2,
            awayScore: 1,
            verified: false
          }
        } as any,
        res
      );

      expect(
        repository.saveExternalResultSource
      ).toHaveBeenCalledWith({
        matchId: 123,
        source: "facebook",
        sourceUrl: "https://www.facebook.com/example",
        homeScore: 2,
        awayScore: 1,
        verified: false
      });

      expect(rebuildStandings)
        .not.toHaveBeenCalled();

      expect(status)
        .toHaveBeenCalledWith(201);

      expect(json)
        .toHaveBeenCalledWith(savedMatch);
    }
  );
  test(
    "saveExternalSource recalcula classificacoes para fonte verificada",
    async () => {
      const status = jest.fn().mockReturnThis();
      const json = jest.fn();

      const savedMatch = {
        id: 123,
        homeTeam: "Equipa A",
        awayTeam: "Equipa B",
        homeScore: 2,
        awayScore: 1,
        verificationStatus: "pending"
      };

      jest.mocked(
        repository.saveExternalResultSource
      ).mockResolvedValue(savedMatch as any);

      jest.mocked(
        rebuildStandings
      ).mockClear();

      const res = {
        status,
        json
      } as any;

      await controller.saveExternalSource(
        {
          body: {
            matchId: 123,
            source: "facebook",
            sourceUrl: "https://www.facebook.com/example",
            homeScore: 2,
            awayScore: 1,
            verified: true
          }
        } as any,
        res
      );

      expect(
        repository.saveExternalResultSource
      ).toHaveBeenCalledWith({
        matchId: 123,
        source: "facebook",
        sourceUrl: "https://www.facebook.com/example",
        homeScore: 2,
        awayScore: 1,
        verified: true
      });

      expect(rebuildStandings)
        .toHaveBeenCalledTimes(1);

      expect(status)
        .toHaveBeenCalledWith(201);

      expect(json)
        .toHaveBeenCalledWith(savedMatch);
    }
  );
});