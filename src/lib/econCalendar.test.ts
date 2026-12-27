import assert from "node:assert/strict";
import { test } from "node:test";
import type { EconEvent, EconGap } from "../api/econCalendar";
import {
  addMonths, clock, coverageWarning, dayDistance, dayText, daysBetween, eventName, filterEvents, filterGaps, fullDay, groupByWeek, kindCategory, kindCountry,
  monthGrid, monthLabel,
  monthSpan, parseList, rangeLabel, remindable, thisWeek, timeLabel, toggled, upcoming, weekEnd, weekStart, whenLine, whenOf,
} from "./econCalendar.ts";

const base: EconEvent = {
  id: "us-fomc-2027-01", kind: "US_FOMC", country: "US", category: "RATE", title: "미국 연준 회의(FOMC)", label: "1월 회의",
  agency: "미국 연방준비제도", date: "2027-01-27", time: "14:00", zone: "America/New_York", zoneName: "미국 동부 시각",
  startsAt: "2027-01-27T19:00:00Z", kstDate: "2027-01-28", kstTime: "04:00", localDateOnly: false, timeBasis: "STANDING",
  timeSourceUrl: "https://example.org/time", note: null, sourceUrl: "https://example.org/schedule",
  releaseUrl: "https://example.org/release", verifiedOn: "2026-12-25", remindAt: "2027-01-27T00:00:00Z",
};
const event = (over: Partial<EconEvent>): EconEvent => ({ ...base, ...over });

const fomc = base;
const gdp = event({
  id: "us-gdp-2027-01", kind: "US_GDP", category: "GROWTH", title: "미국 국내총생산", label: "2026년 4분기 속보치",
  date: "2027-01-28", time: "08:30", startsAt: "2027-01-28T13:30:00Z", kstDate: "2027-01-28", kstTime: "22:30", timeBasis: "LISTED",
});
const bok = event({
  id: "kr-bok-2027-01", kind: "KR_BOK", country: "KR", title: "한국은행 통화정책방향 결정회의", label: "1월 회의",
  date: "2027-01-14", time: null, zone: "Asia/Seoul", zoneName: "한국 시각", startsAt: null, kstDate: "2027-01-14", kstTime: null,
  timeBasis: "NONE", remindAt: "2027-01-13T00:00:00Z",
});
const ecb = event({
  id: "eu-ecb-2027-02", kind: "EU_ECB", country: "EU", title: "유럽중앙은행 통화정책회의", label: "2월 회의",
  date: "2027-02-04", time: "14:15", zone: "Europe/Berlin", zoneName: "중부 유럽 시각", startsAt: "2027-02-04T13:15:00Z",
  kstDate: "2027-02-04", kstTime: "22:15",
});
const strategy = event({
  id: "us-fomc-2027-10", label: "10월 회의", date: "2027-10-27", time: null, startsAt: null, kstDate: "2027-10-27", kstTime: null,
  localDateOnly: true, timeBasis: "NONE",
});
const all = [bok, fomc, gdp, ecb, strategy];

test("한 주는 월요일에 시작해 일요일에 끝난다", () => {
  assert.equal(weekStart("2027-01-28"), "2027-01-25");
  assert.equal(weekEnd("2027-01-28"), "2027-01-31");
  assert.equal(weekStart("2027-01-25"), "2027-01-25");
  assert.equal(weekStart("2027-01-31"), "2027-01-25");
  // 해를 넘는 주
  assert.equal(weekStart("2027-01-01"), "2026-12-28");
  assert.equal(weekEnd("2026-12-28"), "2027-01-03");
});

test("이번 주 일정은 오늘부터 이번 주 일요일까지이고 한국 날짜로 센다", () => {
  assert.deepEqual(thisWeek(all, "2027-01-25").map(item => item.id), ["us-fomc-2027-01", "us-gdp-2027-01"]);
  // 연준 회의는 미국 날짜로는 27일이지만 한국에서는 28일 새벽이다
  assert.deepEqual(thisWeek(all, "2027-01-28").map(item => item.id), ["us-fomc-2027-01", "us-gdp-2027-01"]);
  assert.deepEqual(thisWeek(all, "2027-01-29"), []);
  // 다음 주 월요일의 일정은 이번 주가 아니다
  assert.deepEqual(thisWeek(all, "2027-01-18"), []);
  assert.deepEqual(thisWeek(all, "2027-01-11").map(item => item.id), ["kr-bok-2027-01"]);
});

test("앞으로의 일정에는 오늘 발표하는 일정이 들어간다", () => {
  assert.deepEqual(upcoming(all, "2027-01-28").map(item => item.id), ["us-fomc-2027-01", "us-gdp-2027-01", "eu-ecb-2027-02", "us-fomc-2027-10"]);
  assert.deepEqual(upcoming(all, "2027-10-28"), []);
});

test("나라와 종류로 거른다. 비워 두면 모두 보여 준다", () => {
  assert.equal(filterEvents(all, { countries: [], categories: [] }).length, 5);
  assert.deepEqual(filterEvents(all, { countries: ["KR", "EU"], categories: [] }).map(item => item.id), ["kr-bok-2027-01", "eu-ecb-2027-02"]);
  assert.deepEqual(filterEvents(all, { countries: ["US"], categories: ["GROWTH"] }).map(item => item.id), ["us-gdp-2027-01"]);
  assert.deepEqual(filterEvents(all, { countries: ["KR"], categories: ["GROWTH"] }), []);
});

test("싣지 못한 종류도 나라와 종류로 거른다", () => {
  const gap = (kind: EconGap["kind"]): EconGap => ({ kind, title: kind, agency: "기관", reason: "NOT_PUBLISHED", message: "", officialUrl: "https://example.org", checkedOn: null });
  const gaps = [gap("US_CPI"), gap("US_JOBS"), gap("KR_CPI"), gap("KR_GDP")];
  assert.equal(kindCountry("EU_ECB"), "EU");
  assert.deepEqual((["US_FOMC", "KR_BOK", "EU_ECB", "US_CPI", "KR_JOBS", "US_GDP"] as const).map(kindCategory), ["RATE", "RATE", "RATE", "PRICE", "JOBS", "GROWTH"]);
  assert.equal(filterGaps(gaps, { countries: [], categories: [] }).length, 4);
  assert.deepEqual(filterGaps(gaps, { countries: ["KR"], categories: [] }).map(item => item.kind), ["KR_CPI", "KR_GDP"]);
  assert.deepEqual(filterGaps(gaps, { countries: ["US", "KR"], categories: ["PRICE"] }).map(item => item.kind), ["US_CPI", "KR_CPI"]);
});

test("주소에 적힌 값은 아는 것만, 정해진 순서로 읽는다", () => {
  const countries = ["KR", "US", "EU"] as const;
  assert.deepEqual(parseList("US,KR", countries), ["KR", "US"]);
  assert.deepEqual(parseList("US, XX,US", countries), ["US"]);
  assert.deepEqual(parseList("", countries), []);
});

test("고른 값을 켜고 끈다. 모두 고르면 거르지 않는 것과 같다", () => {
  const countries = ["KR", "US", "EU"] as const;
  assert.equal(toggled([], "US", countries), "US");
  assert.equal(toggled(["US"], "KR", countries), "KR,US");
  assert.equal(toggled(["KR", "US"], "US", countries), "KR");
  assert.equal(toggled(["KR", "US"], "EU", countries), "");
  assert.equal(toggled(["US"], "US", countries), "");
});

test("날짜를 읽기 쉬운 말로 적는다", () => {
  assert.equal(dayText("2027-01-28"), "1월 28일 목요일");
  assert.equal(fullDay("2027-01-28"), "2027년 1월 28일 목요일");
  assert.equal(rangeLabel("2027-01-25", "2027-01-31"), "1월 25일~31일");
  assert.equal(rangeLabel("2026-12-28", "2027-01-03"), "12월 28일~1월 3일");
});

test("오늘과의 거리를 말로 적는다", () => {
  assert.equal(daysBetween("2026-12-25", "2027-01-14"), 20);
  assert.equal(dayDistance("2027-01-28", "2027-01-28"), "오늘");
  assert.equal(dayDistance("2027-01-29", "2027-01-28"), "내일");
  assert.equal(dayDistance("2027-01-30", "2027-01-28"), "모레");
  assert.equal(dayDistance("2027-02-04", "2027-01-28"), "7일 뒤");
  assert.equal(dayDistance("2027-01-27", "2027-01-28"), "어제");
  assert.equal(dayDistance("2027-01-14", "2027-01-28"), "14일 전");
});

test("시각은 오전과 오후로 적는다", () => {
  assert.equal(clock("04:00"), "오전 4:00");
  assert.equal(clock("14:15"), "오후 2:15");
  assert.equal(clock("22:30"), "오후 10:30");
  assert.equal(clock("12:00"), "낮 12:00");
  assert.equal(clock("00:30"), "밤 12:30");
});

test("한국 시각이 기본이고 현지 시각으로 바꿔 볼 수 있다", () => {
  assert.deepEqual(whenOf(fomc, "kst"), { day: "2027-01-28", time: "04:00", zone: "한국 시각", localDay: false });
  assert.deepEqual(whenOf(fomc, "local"), { day: "2027-01-27", time: "14:00", zone: "미국 동부 시각", localDay: false });
  assert.equal(whenLine(fomc, "kst"), "한국 시각 1월 28일 목요일 오전 4:00");
  assert.equal(whenLine(fomc, "local"), "미국 동부 시각 1월 27일 수요일 오후 2:00");
});

test("시각이 없는 일정은 시각을 지어내지 않는다", () => {
  assert.equal(timeLabel(whenOf(bok, "kst")), "시각 미정");
  assert.equal(whenLine(bok, "kst"), "1월 14일 목요일, 시각 미정");
  // 나라 밖 일정에 시각이 없으면 한국 날짜로 바꿀 수 없어 현지 날짜라고 밝힌다
  assert.equal(whenOf(strategy, "kst").localDay, true);
  assert.equal(whenLine(strategy, "kst"), "현지(미국 동부 시각) 날짜 10월 27일 수요일, 시각 미정");
});

test("일정의 이름은 종류와 꼬리말을 잇는다", () => {
  assert.equal(eventName(fomc), "미국 연준 회의(FOMC) 1월 회의");
});

test("주와 날로 묶고, 일정이 없는 주는 만들지 않는다", () => {
  const weeks = groupByWeek(upcoming(all, "2027-01-25"), "2027-01-25");
  assert.deepEqual(weeks.map(week => [week.start, week.title, week.range]), [
    ["2027-01-25", "이번 주", "1월 25일~31일"],
    ["2027-02-01", "다음 주", "2월 1일~7일"],
    ["2027-10-25", "", "10월 25일~31일"],
  ]);
  // 같은 날의 두 일정은 한 날 아래에 시각 순서로 놓인다
  assert.deepEqual(weeks[0].days.map(day => [day.day, day.events.map(item => item.id)]), [["2027-01-28", ["us-fomc-2027-01", "us-gdp-2027-01"]]]);
});

test("현지 시각으로 묶으면 날이 달라질 수 있다", () => {
  const weeks = groupByWeek([fomc, gdp], "2027-01-25", "local");
  assert.deepEqual(weeks[0].days.map(day => day.day), ["2027-01-27", "2027-01-28"]);
});

test("달을 더하고 뺀다", () => {
  assert.equal(addMonths("2027-01", 1), "2027-02");
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2027-01", -1), "2026-12");
  assert.equal(addMonths("2027-03", 10), "2028-01");
  assert.equal(monthLabel("2027-01"), "2027년 1월");
});

test("달력은 오늘의 달부터 마지막 일정의 달까지 넘겨 볼 수 있다", () => {
  assert.deepEqual(monthSpan([bok, fomc, ecb], "2026-12-25"), ["2026-12", "2027-01", "2027-02"]);
  assert.deepEqual(monthSpan([], "2026-12-25"), ["2026-12"]);
  // 지난 일정만 있어도 오늘의 달은 보여 준다
  assert.deepEqual(monthSpan([bok], "2027-03-02"), ["2027-03"]);
});

test("달력은 월요일부터 시작하고 앞뒤 달의 날로 주를 채운다", () => {
  const january = monthGrid("2027-01");
  assert.equal(january.length, 5);
  assert.ok(january.every(week => week.length === 7));
  assert.deepEqual(january[0][0], { day: "2026-12-28", inMonth: false });
  assert.deepEqual(january[0][4], { day: "2027-01-01", inMonth: true });
  assert.deepEqual(january[4][6], { day: "2027-01-31", inMonth: true });
  // 2027년 2월은 월요일에 시작해 일요일에 끝나 꼭 네 주다
  const february = monthGrid("2027-02");
  assert.equal(february.length, 4);
  assert.ok(february.flat().every(day => day.inMonth));
  // 여섯 주에 걸치는 달
  assert.equal(monthGrid("2027-05").length, 6);
  assert.equal(monthGrid("2027-05").flat().filter(day => day.inMonth).length, 31);
});

test("전날 알림은 넣는 시각이 지나기 전에만 걸 수 있다", () => {
  assert.equal(remindable(fomc, Date.parse("2027-01-26T23:59:00Z")), true);
  assert.equal(remindable(fomc, Date.parse("2027-01-27T00:00:00Z")), false);
});

test("남은 일정이 60일 아래면 운영 화면에 알릴 말을 만든다", () => {
  assert.equal(coverageWarning({ warning: false, upcoming: 36, daysLeft: 356 }), null);
  assert.equal(coverageWarning({ warning: true, upcoming: 3, daysLeft: 59 }), "경제 일정이 59일 치만 남았어요.");
  assert.equal(coverageWarning({ warning: true, upcoming: 1, daysLeft: 0 }), "오늘 일정이 실어 둔 마지막 경제 일정이에요.");
  assert.ok(coverageWarning({ warning: true, upcoming: 0, daysLeft: -3 })?.startsWith("실어 둔 경제 일정이 모두 지났어요."));
  assert.ok(coverageWarning({ warning: true, upcoming: 0, daysLeft: null })?.startsWith("실어 둔 경제 일정이 모두 지났어요."));
});
