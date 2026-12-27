import { addDays } from "./day.ts";

/**
 * 달력 파일(.ics, RFC 5545)을 글자로 만든다. 휴대폰과 컴퓨터의 달력 앱이 그대로 읽는다.
 * 시각이 있는 일정은 세계 표준시(UTC)로 적어, 어느 나라의 달력에서 열어도 그곳 시각으로 맞게 보인다.
 */

export interface IcsItem {
  /** 다시 받아도 같은 일정으로 알아보게 하는 이름 */
  uid: string;
  summary: string;
  description: string;
  url: string | null;
  /** 시작하는 순간(ISO). 시각이 없으면 null이고 day를 하루 종일 일정으로 적는다. */
  startsAt: string | null;
  /** 하루 종일 일정의 날짜(YYYY-MM-DD) */
  day: string;
  /** 시각이 있는 일정의 길이(분) */
  minutes: number;
}

/** 쉼표, 쌍반점, 역빗금, 줄바꿈을 규격에 맞게 적는다. */
export function icsText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
}

const encoder = new TextEncoder();

/** 한 줄은 75바이트까지다. 넘으면 다음 줄을 빈칸으로 시작해 잇는다. 한글 한 글자를 가운데서 자르지 않는다. */
export function icsFold(line: string): string {
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    // 이어지는 줄은 맨 앞의 빈칸 한 바이트를 뺀 74바이트까지 담는다.
    if (size + bytes > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

/** 20270127T190000Z */
export const icsInstant = (at: number) => new Date(at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

const icsDay = (day: string) => day.replaceAll("-", "");

function eventLines(item: IcsItem, stamp: number): string[] {
  const lines = ["BEGIN:VEVENT", `UID:${item.uid}`, `DTSTAMP:${icsInstant(stamp)}`];
  if (item.startsAt === null) {
    lines.push(`DTSTART;VALUE=DATE:${icsDay(item.day)}`, `DTEND;VALUE=DATE:${icsDay(addDays(item.day, 1))}`);
  } else {
    const start = Date.parse(item.startsAt);
    lines.push(`DTSTART:${icsInstant(start)}`, `DTEND:${icsInstant(start + item.minutes * 60_000)}`);
  }
  lines.push(`SUMMARY:${icsText(item.summary)}`, `DESCRIPTION:${icsText(item.description)}`);
  if (item.url) lines.push(`URL:${item.url}`);
  // 달력에서 다른 일정을 막지 않게 "한가함"으로 둔다. 발표를 기다리는 일정이지 자리를 비우는 일정이 아니다.
  lines.push("TRANSP:TRANSPARENT", "END:VEVENT");
  return lines;
}

/**
 * 달력 파일 하나. 줄 끝은 CRLF다.
 * @param name 달력 앱에 보이는 달력 이름
 * @param stamp 파일을 만든 순간
 */
export function icsCalendar(items: IcsItem[], name: string, stamp: number): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//naran//econ-calendar//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsText(name)}`,
    ...items.flatMap(item => eventLines(item, stamp)),
    "END:VCALENDAR",
  ];
  return `${lines.map(icsFold).join("\r\n")}\r\n`;
}
