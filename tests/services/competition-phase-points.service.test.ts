import {
  calculateCarriedPoints,
  calculatePhaseTotalPoints
} from "../../src/services/competition-phase-points.service";

describe("competition-phase-points.service", () => {
  describe("transporte de um terco dos pontos", () => {
    test.each([
      [0, 0],
      [3, 1],
      [6, 2],
      [12, 4]
    ])(
      "transporta %i pontos como %i",
      (firstPhasePoints, expected) => {
        const result =
          calculateCarriedPoints(firstPhasePoints);

        expect(result.numerator).toBe(expected);
        expect(result.denominator).toBe(1);
      }
    );

    test.each([
      [7, 7],
      [8, 8],
      [10, 10]
    ])(
      "preserva %i/3 sem arredondamento",
      (firstPhasePoints, expectedNumerator) => {
        const result =
          calculateCarriedPoints(firstPhasePoints);

        expect(result.numerator)
          .toBe(expectedNumerator);

        expect(result.denominator)
          .toBe(3);
      }
    );
  });
  describe("total de pontos da segunda fase", () => {
    test.each([
      [9, 6, 9, 1],
      [7, 3, 16, 3],
      [8, 4, 20, 3],
      [10, 6, 28, 3],
      [0, 5, 5, 1]
    ])(
      "soma %i pontos da primeira fase com %i da segunda",
      (
        firstPhasePoints,
        secondPhasePoints,
        expectedNumerator,
        expectedDenominator
      ) => {
        const result = calculatePhaseTotalPoints(
          firstPhasePoints,
          secondPhasePoints
        );

        expect(result).toEqual({
          numerator: expectedNumerator,
          denominator: expectedDenominator
        });
      }
    );
  });
  describe("validacao de pontos", () => {
    test.each([
      [-1],
      [1.5],
      [NaN],
      [Infinity],
      [-Infinity],
      [Number.MAX_SAFE_INTEGER + 1]
    ])(
      "rejeita pontos invalidos da primeira fase: %s",
      (points) => {
        expect(() =>
          calculateCarriedPoints(points)
        ).toThrow();
      }
    );

    test.each([
      [-1],
      [2.5],
      [NaN],
      [Infinity],
      [-Infinity],
      [Number.MAX_SAFE_INTEGER + 1]
    ])(
      "rejeita pontos invalidos da segunda fase: %s",
      (points) => {
        expect(() =>
          calculatePhaseTotalPoints(6, points)
        ).toThrow();
      }
    );

    test(
      "rejeita total superior ao limite seguro",
      () => {
        expect(() =>
          calculatePhaseTotalPoints(
            Number.MAX_SAFE_INTEGER,
            Number.MAX_SAFE_INTEGER
          )
        ).toThrow();
      }
    );
  });
});