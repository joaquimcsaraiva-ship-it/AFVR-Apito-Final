import * as cheerio from "cheerio";

export type FpfMatchEventType =
  | "goal"
  | "yellow_card"
  | "red_card"
  | "substitution"
  | "start"
  | "end"
  | "unknown";

export interface FpfMatchPlayer {
  fpfPlayerId: number | null;
  team: "home" | "away";
  role: "starter" | "substitute";
  shirtNumber: number | null;
  name: string;
}

export interface FpfMatchEvent {
  type: FpfMatchEventType;
  period: "first_half" | "second_half" | null;
  minute: number | null;
  addedTime: number | null;
  minuteLabel: string | null;

  playerName: string | null;

  playerInName: string | null;
  playerOutName: string | null;

  homeScore: number | null;
  awayScore: number | null;

  rawEventType: string | null;
}

export interface FpfMatchDetail {
  homeTeam: string | null;
  awayTeam: string | null;

  homeFpfClubId: number | null;
  awayFpfClubId: number | null;

  homeScore: number | null;
  awayScore: number | null;

  playedAtText: string | null;
  venue: string | null;

  players: FpfMatchPlayer[];
  events: FpfMatchEvent[];
}

function cleanText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function parseNumericId(
  value: string | undefined,
  pattern: RegExp
): number | null {
  if (!value) return null;

  const match = value.match(pattern);
  if (!match?.[1]) return null;

 const parsed = Number(match[1]);
  return Number.isInteger(parsed) ? parsed : null;
}
function parseMinute(value: string): {
  minute: number | null;
  addedTime: number | null;
  minuteLabel: string | null;
} {
  const label = cleanText(value);

  if (!label) {
    return {
      minute: null,
      addedTime: null,
      minuteLabel: null
    };
  }

  const match = label.match(
    /(\d{1,3})\s*'\s*(?:\+\s*(\d{1,2})\s*'?)?/
  );

  if (!match) {
    return {
      minute: null,
      addedTime: null,
      minuteLabel: label
    };
  }

  return {
    minute: Number(match[1]),
    addedTime: match[2] ? Number(match[2]) : null,
    minuteLabel: label
  };
}

function eventTypeFromIcon(
  src: string | undefined
): FpfMatchEventType {
  const normalized = (src ?? "").toLowerCase();

  if (normalized.includes("icon-goal")) return "goal";
  if (normalized.includes("icon-yellow-card")) return "yellow_card";
  if (normalized.includes("icon-red-card")) return "red_card";
  if (normalized.includes("icon-substitution")) return "substitution";
  if (normalized.includes("icon-start")) return "start";
  if (normalized.includes("icon-end")) return "end";

  return "unknown";
}

function parseScore(value: string): {
  homeScore: number | null;
  awayScore: number | null;
} {
  const match = cleanText(value).match(
    /\b(\d{1,2})\s*[-–]\s*(\d{1,2})\b/
  );

  if (!match) {
    return {
      homeScore: null,
      awayScore: null
    };
  }

  return {
    homeScore: Number(match[1]),
    awayScore: Number(match[2])
  };
}
export function parseFpfMatchDetail(
  html: string
): FpfMatchDetail {
  const $ = cheerio.load(html);

  const resume = $(".game-resume").first();

  const strongTexts = resume
    .find("strong")
    .map((_index, element) =>
      cleanText($(element).text())
    )
    .get()
    .filter(Boolean);

  const homeTeam =
    strongTexts.length >= 3 ? strongTexts[0] : null;

  const scoreText =
    strongTexts.length >= 3 ? strongTexts[1] : "";

  const awayTeam =
    strongTexts.length >= 3 ? strongTexts[2] : null;

  const finalScore = parseScore(scoreText ?? "");

  const clubImages = resume.find(
    'img[src*="/Club/Logo/"]'
  );

  const homeFpfClubId = parseNumericId(
    clubImages.eq(0).attr("src"),
    /\/Club\/Logo\/(\d+)/i
  );

  const awayFpfClubId = parseNumericId(
    clubImages.eq(1).attr("src"),
    /\/Club\/Logo\/(\d+)/i
  );

  const infoText = cleanText(
    $(".info-time-place").first().text()
  );

  const playedAtMatch = infoText.match(
    /Data:\s*(.+?)\s+Hora:\s*(\d{1,2}:\d{2})\s+/i
  );

  const venueMatch = infoText.match(
    /(?:Estádio|Estadio|EstÃ¡dio):\s*(.+)$/i
  );
  const playedAtText = playedAtMatch
    ? `${cleanText(playedAtMatch[1] ?? "")} ${cleanText(
        playedAtMatch[2] ?? ""
      )}`
    : null;

  const venue = venueMatch
    ? cleanText(venueMatch[1] ?? "")
    : null;

  const players: FpfMatchPlayer[] = [];

  const findSection = (title: string) =>
    $("section")
      .filter((_index, element) => {
        const section = $(element);

        const sectionTitle = cleanText(
          section
            .children(".title-bar")
            .first()
            .text()
        );

        return sectionTitle === title;
      })
      .first();

  const parsePlayers = (
    section: cheerio.Cheerio<any>,
    selector: string,
    team: "home" | "away",
    role: "starter" | "substitute"
  ) => {
    section
      .find(selector)
      .find(".player")
      .each((_index, element) => {
        const player = $(element);

        const fpfPlayerId = parseNumericId(
          player
            .find('img[src*="/Player/Logo/"]')
            .first()
            .attr("src"),
          /\/Player\/Logo\/(\d+)/i
        );

        const numberText = cleanText(
          player.find("strong").first().text()
        );

        const shirtNumber = /^\d+$/.test(numberText)
          ? Number(numberText)
          : null;

        const clone = player.clone();

        clone.find(".photo").remove();
        clone.find("strong").first().remove();

        const name = cleanText(clone.text());

        if (!name) return;

        players.push({
          fpfPlayerId,
          team,
          role,
          shirtNumber,
          name
        });
      });
  };

  const startersSection =
    findSection("Equipas Iniciais");

  const substitutesSection =
    findSection("Suplentes");

  parsePlayers(
    startersSection,
    ".lineup-team.home-team",
    "home",
    "starter"
  );

  parsePlayers(
    startersSection,
    ".lineup-team.away-team",
    "away",
    "starter"
  );

  parsePlayers(
    substitutesSection,
    ".lineup-team.home-team",
    "home",
    "substitute"
  );

  parsePlayers(
    substitutesSection,
    ".lineup-team.away-team",
    "away",
    "substitute"
  );

  const events: FpfMatchEvent[] = [];

  let currentPeriod:
    | "first_half"
    | "second_half"
    | null = null;

  $(".timeline")
    .children()
    .each((_index, element) => {
      const node = $(element);

      if (node.hasClass("timeline-title")) {
        const title = cleanText(
          node.text()
        ).toLowerCase();

        if (title.includes("1ª")) {
          currentPeriod = "first_half";
        } else if (title.includes("2ª")) {
          currentPeriod = "second_half";
        }

        return;
      }

      node
        .find(".timeline-item")
        .each((_eventIndex, eventElement) => {
          const event = $(eventElement);

          const minuteText = cleanText(
            event.find(".top-tag").first().text()
          );

          const minute = parseMinute(minuteText);

          const iconSrc = event
            .find(".icon img")
            .first()
            .attr("src");

          const type =
            eventTypeFromIcon(iconSrc);

          const bottomTag = event
            .find(".bottom-tag")
            .first();

          let playerName: string | null =
            null;

          let playerInName: string | null =
            null;

          let playerOutName: string | null =
            null;

          if (type === "substitution") {
            playerInName =
              cleanText(
                bottomTag
                  .find(".in")
                  .first()
                  .text()
              ) || null;

            playerOutName =
              cleanText(
                bottomTag
                  .find(".out")
                  .first()
                  .text()
              ) || null;
          } else {
            playerName =
              cleanText(
                bottomTag
                  .find("strong")
                  .first()
                  .text()
              ) || null;
          }

          const eventScore =
            type === "goal"
              ? parseScore(bottomTag.text())
              : {
                  homeScore: null,
                  awayScore: null
                };

          events.push({
            type,
            period: currentPeriod,
            minute: minute.minute,
            addedTime: minute.addedTime,
            minuteLabel:
              minute.minuteLabel,
            playerName,
            playerInName,
            playerOutName,
            homeScore:
              eventScore.homeScore,
            awayScore:
              eventScore.awayScore,
            rawEventType:
              iconSrc ?? null
          });
        });
    });
  return {
    homeTeam,
    awayTeam,
    homeFpfClubId,
    awayFpfClubId,
    homeScore: finalScore.homeScore,
    awayScore: finalScore.awayScore,
    playedAtText,
    venue,
    players,
    events
  };
}
