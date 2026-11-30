import { saveMatchSource } from "../../src/repositories/match-source.repository";
import { ResultSource } from "../../src/types/result-source";

describe("match-source.repository", () => {
  test("grava a fonte de forma atomica com ON CONFLICT", async () => {
    const query = jest.fn().mockResolvedValue({
      rows: [],
      rowCount: 1
    });

    await saveMatchSource(
      { query },
      411,
      ResultSource.FPF,
      100,
      null,
      3,
      1
    );

    expect(query).toHaveBeenCalledTimes(1);

    const [sql, params] = query.mock.calls[0];

    expect(sql).toContain("INSERT INTO match_sources");
    expect(sql).toContain("ON CONFLICT (match_id, source)");
    expect(sql).toContain("DO UPDATE SET");

    expect(params).toEqual([
      411,
      ResultSource.FPF,
      100,
      null,
      3,
      1
    ]);
  });
});