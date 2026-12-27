import assert from "node:assert/strict";
import { test } from "node:test";
import type { EconEvent } from "../api/econCalendar";
import { econIcs, icsFileName, icsItem } from "./econIcs.ts";
import { icsCalendar, icsFold, icsInstant, icsText, type IcsItem } from "./ics.ts";

const STAMP = Date.parse("2026-12-25T03:00:00Z");
const bytes = (value: string) => new TextEncoder().encode(value).length;

const timed: IcsItem = {
  uid: "a@test", summary: "회의, 그리고 발표", description: "첫 줄\n둘째 줄; 끝", url: "https://example.org/a",
  startsAt: "2027-01-27T19:00:00Z", day: "2027-01-28", minutes: 30,
};
const allDay: IcsItem = { ...timed, uid: "b@test", startsAt: null, day: "2027-12-31" };

test("쉼표, 쌍반점, 역빗금, 줄바꿈을 규격대로 적는다", () => {
  assert.equal(icsText("a,b;c\\d\ne\r\nf"), "a\\,b\\;c\\\\d\\ne\\nf");
});

test("순간은 세계 표준시로 적는다", () => {
  assert.equal(icsInstant(Date.parse("2027-01-27T19:00:00Z")), "20270127T190000Z");
});

test("긴 줄은 75바이트에서 접고 한글을 가운데서 자르지 않는다", () => {
  const line = `DESCRIPTION:${"가나다라마바사".repeat(20)}`;
  const folded = icsFold(line).split("\r\n");
  assert.ok(folded.length > 1);
  assert.ok(folded.every(part => bytes(part) <= 75), "한 줄이 75바이트를 넘지 않는다");
  assert.ok(folded.slice(1).every(part => part.startsWith(" ")), "이어지는 줄은 빈칸으로 시작한다");
  // 접은 것을 펴면 처음 그대로다
  assert.equal(folded.map((part, index) => (index === 0 ? part : part.slice(1))).join(""), line);
  assert.equal(icsFold("SUMMARY:짧은 줄"), "SUMMARY:짧은 줄");
});

test("시각이 있는 일정은 시작과 끝을 세계 표준시로 적는다", () => {
  const text = icsCalendar([timed], "경제 일정", STAMP);
  assert.ok(text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(text.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n"));
  assert.ok(text.includes("\r\nUID:a@test\r\n"));
  assert.ok(text.includes("\r\nDTSTAMP:20261225T030000Z\r\n"));
  assert.ok(text.includes("\r\nDTSTART:20270127T190000Z\r\nDTEND:20270127T193000Z\r\n"));
  assert.ok(text.includes("\r\nSUMMARY:회의\\, 그리고 발표\r\n"));
  assert.ok(text.includes("\r\nDESCRIPTION:첫 줄\\n둘째 줄\\; 끝\r\n"));
  assert.ok(text.includes("\r\nURL:https://example.org/a\r\n"));
  // 줄 끝은 모두 CRLF다
  assert.equal(text.replaceAll("\r\n", "").includes("\n"), false);
});

test("시각이 없는 일정은 하루 종일 일정으로 적고 끝은 다음 날이다", () => {
  const text = icsCalendar([allDay], "경제 일정", STAMP);
  assert.ok(text.includes("\r\nDTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101\r\n"));
  assert.equal(text.includes("DTSTART:"), false);
});

test("여러 일정을 한 파일에 담는다", () => {
  const text = icsCalendar([timed, allDay], "경제 일정", STAMP);
  assert.equal(text.match(/BEGIN:VEVENT/g)?.length, 2);
  assert.equal(text.match(/BEGIN:VCALENDAR/g)?.length, 1);
  assert.equal(icsCalendar([], "빈 달력", STAMP).includes("VEVENT"), false);
});

const fomc: EconEvent = {
  id: "us-fomc-2027-01", kind: "US_FOMC", country: "US", category: "RATE", title: "미국 연준 회의(FOMC)", label: "1월 회의",
  agency: "미국 연방준비제도", date: "2027-01-27", time: "14:00", zone: "America/New_York", zoneName: "미국 동부 시각",
  startsAt: "2027-01-27T19:00:00Z", kstDate: "2027-01-28", kstTime: "04:00", localDateOnly: false, timeBasis: "STANDING",
  timeSourceUrl: "https://example.org/time", note: null, sourceUrl: "https://example.org/schedule",
  releaseUrl: "https://example.org/release", verifiedOn: "2026-12-25", remindAt: "2027-01-27T00:00:00Z",
};
const bok: EconEvent = {
  ...fomc, id: "kr-bok-2027-01", kind: "KR_BOK", country: "KR", title: "한국은행 통화정책방향 결정회의", date: "2027-01-14", time: null,
  zone: "Asia/Seoul", zoneName: "한국 시각", startsAt: null, kstDate: "2027-01-14", kstTime: null, timeBasis: "NONE",
};

test("경제 일정은 이름과 공식 주소를 담고 예상치는 담지 않는다", () => {
  const item = icsItem(fomc);
  assert.equal(item.uid, "us-fomc-2027-01@econ-calendar.naran");
  assert.equal(item.summary, "미국 연준 회의(FOMC) 1월 회의");
  assert.equal(item.startsAt, "2027-01-27T19:00:00Z");
  assert.ok(item.description.includes("한국 시각 1월 28일 목요일 오전 4:00"));
  assert.ok(item.description.includes("현지 시각: 미국 동부 시각 2027-01-27 14:00"));
  assert.ok(item.description.includes("https://example.org/release"));
  assert.ok(item.description.includes("https://example.org/schedule (2026-12-25에 확인)"));
  assert.equal(/예상|전망치|오를|내릴/.test(item.description), false);
});

test("시각이 없는 경제 일정은 한국 날짜의 하루 종일 일정이 된다", () => {
  const item = icsItem(bok);
  assert.equal(item.startsAt, null);
  assert.equal(item.day, "2027-01-14");
  assert.equal(item.description.includes("현지 시각:"), false);
  assert.ok(econIcs([bok], STAMP).includes("DTSTART;VALUE=DATE:20270114"));
});

test("같은 일정을 다시 받아도 같은 이름을 쓴다", () => {
  assert.equal(icsItem(fomc).uid, icsItem({ ...fomc, label: "바뀐 꼬리말" }).uid);
});

test("파일 이름은 하나면 그 일정으로, 여럿이면 묶음으로 짓는다", () => {
  assert.equal(icsFileName([fomc]), "econ-us-fomc-2027-01.ics");
  assert.equal(icsFileName([fomc, bok]), "econ-calendar.ics");
});
