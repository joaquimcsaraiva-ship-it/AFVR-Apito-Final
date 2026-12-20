export interface StandingPositionInput {
  groupName: string | null;
  phaseName?: string | null;
  teamName: string;
  points: number;
}

export function assignPositionsByGroup<
  T extends StandingPositionInput
>(rows: T[]): Array<T & { position: number }> {
  const groupCounters = new Map<string, number>();

  return rows.map((row) => {
    const groupKey = JSON.stringify([
      row.phaseName ?? null,
      row.groupName
    ]);

    const position =
      (groupCounters.get(groupKey) ?? 0) + 1;

    groupCounters.set(groupKey, position);

    return {
      ...row,
      position
    };
  });
}