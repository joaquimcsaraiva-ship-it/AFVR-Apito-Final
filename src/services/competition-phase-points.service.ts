export interface FractionalPoints {
  numerator: number;
  denominator: number;
}

export function calculateCarriedPoints(
  firstPhasePoints: number
): FractionalPoints {
  if (
    !Number.isSafeInteger(firstPhasePoints) ||
    firstPhasePoints < 0
  ) {
    throw new Error(
      "Os pontos da primeira fase devem ser um inteiro nao negativo."
    );
  }

  const denominator = 3;

  if (firstPhasePoints % denominator === 0) {
    return {
      numerator: firstPhasePoints / denominator,
      denominator: 1
    };
  }

  return {
    numerator: firstPhasePoints,
    denominator
  };
}
export function calculatePhaseTotalPoints(
  firstPhasePoints: number,
  secondPhasePoints: number
): FractionalPoints {
  if (
    !Number.isSafeInteger(secondPhasePoints) ||
    secondPhasePoints < 0
  ) {
    throw new Error(
      "Os pontos da segunda fase devem ser um inteiro nao negativo."
    );
  }

  const carried =
    calculateCarriedPoints(firstPhasePoints);

  const numerator =
    carried.numerator +
    secondPhasePoints * carried.denominator;

  if (!Number.isSafeInteger(numerator)) {
    throw new Error(
      "O total de pontos excede o limite de inteiros seguros."
    );
  }

  if (numerator % carried.denominator === 0) {
    return {
      numerator: numerator / carried.denominator,
      denominator: 1
    };
  }

  return {
    numerator,
    denominator: carried.denominator
  };
}