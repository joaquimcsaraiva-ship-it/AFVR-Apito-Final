export interface StandingPositionInput {
  groupName: string | null;
  teamName: string;
  points: number;
}

export function assignPositionsByGroup<
  T extends StandingPositionInput
>(rows: T[]): Array<T & { position: number }> {
  const groupCounters = new Map<string | null, number>();

  return rows.map((row) => {
    const position =
      (groupCounters.get(row.groupName) ?? 0) + 1;

    groupCounters.set(row.groupName, position);

    return {
      ...row,
      position
    };
  });
}