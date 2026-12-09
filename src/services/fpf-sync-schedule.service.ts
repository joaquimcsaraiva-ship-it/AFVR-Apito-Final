const LISBON_TIME_ZONE = "Europe/Lisbon";

export interface LisbonDateTime {
  weekday: string;
  hour: number;
  minute: number;
}

export interface FpfSyncScheduleDecision {
  allowed: boolean;
  reason: string;
  localTime: LisbonDateTime;
}

export function getLisbonDateTime(
  date: Date
): LisbonDateTime {
  const formatter = new Intl.DateTimeFormat(
    "en-GB",
    {
      timeZone: LISBON_TIME_ZONE,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }
  );

  const parts =
    formatter.formatToParts(date);

  const weekday =
    parts.find(
      (part) => part.type === "weekday"
    )?.value;

  const hour =
    Number(
      parts.find(
        (part) => part.type === "hour"
      )?.value
    );

  const minute =
    Number(
      parts.find(
        (part) => part.type === "minute"
      )?.value
    );

  if (
    !weekday ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute)
  ) {
    throw new Error(
      "Não foi possível determinar a hora de Lisboa."
    );
  }

  return {
    weekday,
    hour,
    minute
  };
}

export function evaluateFpfSyncSchedule(
  date: Date
): FpfSyncScheduleDecision {
  const localTime =
    getLisbonDateTime(date);

  const isWeekend =
    localTime.weekday === "Sat" ||
    localTime.weekday === "Sun";

  if (isWeekend) {
    const insideWeekendWindow =
      localTime.hour >= 11 &&
      (
        localTime.hour < 20 ||
        (
          localTime.hour === 20 &&
          localTime.minute === 0
        )
      ) &&
      localTime.minute % 15 === 0;

    return {
      allowed: insideWeekendWindow,
      reason: insideWeekendWindow
        ? "Janela de fim de semana."
        : "Fora da janela de fim de semana.",
      localTime
    };
  }

  const isWeekdayRun =
    localTime.minute === 0 &&
    (
      localTime.hour === 9 ||
      localTime.hour === 18
    );

  return {
    allowed: isWeekdayRun,
    reason: isWeekdayRun
      ? "Horário de sincronização em dia útil."
      : "Fora dos horários dos dias úteis.",
    localTime
  };
}