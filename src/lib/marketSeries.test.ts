import { test } from "node:test";
import assert from "node:assert/strict";
import type { MarketObs, MarketSeries } from "../api/types";
import { MARKET_EVENTS } from "../content/marketEvents.ts";
import { GROUPS, SERIES_COPY, SOURCE_NOTES, copyOf, seriesOfConcept } from "../content/marketSeries.ts";
import {
  against, changeFrom, dayFull, eventsWithin, exchanged, formatValue, hasThinned, headlines, markLabels, moved, nearestIndex,
  pricedNow, quietText, sinceText, timeScale, timeTicks, valueRange, yearInterest,
} from "./marketSeries.ts";

/** 손으로 지은 값. 실제 시세가 아니다. */
const obs = (date: string, value: number): MarketObs => ({ date, value });
const series = (id: string, value: number | null, more: Partial<MarketSeries> = {}): MarketSeries => ({
  id, name: id, unit: "", kind: "FX", frequency: "DAILY", computed: false, sourceId: "FRB_H10", sourceName: "", sourceUrl: "",
  status: value === null ? "UNAVAILABLE" : "AVAILABLE", asOf: value === null ? null : "2030-06-28", fetchedAt: null, value,
  previous: null, monthAgo: null, yearAgo: null, quietDays: null, firstDate: null, yearLow: null, yearHigh: null, trend: [], ...more,
});
const WON = copyOf("USD_KRW")!;
const RATE = copyOf("US_EFFR")!;

test("차이는 화면 자릿수에서 견주고, 그 자릿수에서 같으면 같다고 한다", () => {
  const up = changeFrom(110, 100, 2);
  assert.deepEqual([up.direction, up.diff, up.ratio?.toFixed(6)], ["up", 10, "10.000000"]);
  assert.equal(changeFrom(100.004, 100, 2).direction, "flat");
  assert.equal(changeFrom(3.25, 3.5, 2).direction, "down");
  assert.equal(changeFrom(1, 0, 2).ratio, null);
});

test("환율은 비율까지, 금리는 %p만 적는다", () => {
  assert.equal(sinceText("한 달 전", changeFrom(110, 100, 2), WON), "한 달 전보다 10.00원(10.0%) 높아요");
  assert.equal(sinceText("1년 전", changeFrom(3.25, 3.5, 2), RATE), "1년 전보다 0.25%p 낮아요");
  assert.equal(sinceText("1년 전", changeFrom(3.5, 3.5, 2), RATE), "1년 전과 같아요");
  assert.equal(sinceText("한 달 전", changeFrom(110, 100, 2), WON, true), "한 달 전보다 10.00원(10.0%) 높고");
  assert.equal(sinceText("한 달 전", changeFrom(100, 100, 2), WON, true), "한 달 전과 같고");
});

test("값이 없으면 견주지 않는다", () => {
  assert.equal(against(series("USD_KRW", null), obs("2030-05-28", 100), 2), null);
  assert.equal(against(series("USD_KRW", 110), null, 2), null);
  assert.equal(against(series("USD_KRW", 110), obs("2030-05-28", 100), 2)?.direction, "up");
});

test("지금 문장은 받은 값으로만 만든다", () => {
  const lines = headlines([
    series("USD_KRW", 110, { monthAgo: obs("2030-05-28", 100), yearAgo: obs("2029-06-28", 120) }),
    series("US_T10Y", 4, { kind: "RATE" }),
    series("US_T2Y", 4.5, { kind: "RATE" }),
    series("US_CPI_YOY", 2.5, { kind: "INFLATION", asOf: "2030-05-01", previous: obs("2030-04-01", 2.7) }),
  ], SERIES_COPY);
  assert.deepEqual(lines, [
    "원/달러 환율은 1달러에 110.00원이에요. 한 달 전보다 10.00원(10.0%) 높고, 1년 전보다 10.00원(8.3%) 낮아요.",
    "미국 국채 금리는 10년이 연 4.00%, 2년이 연 4.50%예요. 2년이 10년보다 0.50%p 높아요.",
    "미국 소비자물가는 2030년 5월에 1년 전 같은 달보다 2.5% 올랐어요. 그 앞 달의 상승률은 2.7%였어요.",
  ]);
  assert.deepEqual(headlines([series("USD_KRW", null), series("US_T10Y", 4)], SERIES_COPY), []);
  assert.deepEqual(headlines([series("USD_KRW", 110)], SERIES_COPY), ["원/달러 환율은 1달러에 110.00원이에요."]);
});

test("문장에 앞날을 내다보거나 사고팔 때를 알리는 말이 없다", () => {
  const banned = /(전망|예상|오를 것|내릴 것|될 것|살 때|팔 때|매수|매도|사세요|파세요|기회)/;
  const copy = SERIES_COPY.flatMap(item => [item.short, ...item.read]);
  for (const line of [...copy, ...GROUPS.map(group => group.lead), ...MARKET_EVENTS.map(event => event.text)]) assert.doesNotMatch(line, banned, line);
});

test("시리즈 글은 열 개이고 모두 읽는 법 세 줄과 이어 볼 곳이 있다", () => {
  assert.equal(SERIES_COPY.length, 10);
  assert.equal(new Set(SERIES_COPY.map(item => item.id)).size, 10);
  for (const item of SERIES_COPY) {
    assert.equal(item.read.length, 3);
    assert.ok(item.concepts.length > 0 && item.terms.length > 0, item.id);
    assert.ok(GROUPS.some(group => group.id === item.group));
    for (const link of [...item.concepts, ...item.terms]) assert.match(link.to, /^\/(learn|glossary)\/[a-z0-9-]+$/);
  }
  assert.deepEqual(Object.keys(SOURCE_NOTES).sort(), ["BLS_CPI", "ECB_FX", "FRB_H10", "FRB_H15"]);
});

test("표시하는 날은 날짜순이고 공공 기관 주소를 단다", () => {
  const days = MARKET_EVENTS.map(event => event.date);
  assert.deepEqual(days, [...days].sort());
  const hosts = new Set(["www.federalreservehistory.org", "www.federalreserve.gov", "www.ecb.europa.eu", "theme.archives.go.kr"]);
  for (const event of MARKET_EVENTS) {
    assert.ok(hosts.has(new URL(event.url).host), event.url);
    assert.doesNotMatch(event.text, /(때문|탓|덕분|영향으로|그래서|결과로)/, event.text);
  }
  assert.deepEqual(eventsWithin(MARKET_EVENTS, "2008-01-01", "2012-12-31").map(event => event.date), ["2008-09-15", "2008-12-16", "2012-07-26"]);
});

test("가까이 붙은 날의 번호는 한 자리에 모아 적는다", () => {
  const events = eventsWithin(MARKET_EVENTS, "1990-01-01", "2010-01-01");
  const labels = markLabels(events, timeScale("1990-01-01", "2010-01-01"));
  assert.deepEqual(labels.map(item => item.label), ["1~3", "4, 5"]);
  assert.ok(labels[0].at > 0.41 && labels[0].at < 0.42);
  assert.deepEqual(markLabels(events.slice(0, 1), timeScale("1990-01-01", "2010-01-01")).map(item => item.label), ["1"]);
});

test("가리킨 자리에서 가장 가까운 점을 고른다", () => {
  const points = [obs("2030-01-01", 1), obs("2030-01-11", 2), obs("2030-01-21", 3), obs("2030-01-31", 4)];
  assert.equal(nearestIndex([], 0.5), -1);
  assert.equal(nearestIndex(points, 0), 0);
  assert.equal(nearestIndex(points, 1), 3);
  assert.equal(nearestIndex(points, 0.3), 1);
  assert.equal(nearestIndex(points, 0.55), 2);
  assert.equal(nearestIndex([obs("2030-01-01", 1)], 0.7), 0);
});

test("화살표 키는 한 점씩, 처음에는 마지막 점부터 옮긴다", () => {
  assert.equal(moved(null, "ArrowLeft", 5), 4);
  assert.equal(moved(4, "ArrowLeft", 5), 3);
  assert.equal(moved(4, "ArrowRight", 5), 4);
  assert.equal(moved(0, "ArrowLeft", 5), 0);
  assert.equal(moved(30, "ArrowLeft", 50, true), 20);
  assert.equal(moved(30, "PageDown", 50), 40);
  assert.equal(moved(3, "Home", 5), 0);
  assert.equal(moved(1, "End", 5), 4);
  assert.equal(moved(2, "Enter", 5), 2);
  assert.equal(moved(null, "ArrowLeft", 0), null);
});

test("세로 범위는 위아래를 조금 띄우고, 값이 하나뿐이어도 높이가 있다", () => {
  const [low, high] = valueRange([obs("2030-01-01", 10), obs("2030-01-02", 20)]);
  assert.ok(low < 10 && low > 9 && high > 20 && high < 21);
  const flat = valueRange([obs("2030-01-01", 0)]);
  assert.ok(flat[0] < 0 && flat[1] > 0);
  assert.deepEqual(valueRange([]), [0, 1]);
});

test("가로 눈금은 짧은 기간에는 달, 긴 기간에는 해로 적는다", () => {
  assert.deepEqual(timeTicks("2029-06-28", "2030-06-28").map(tick => tick.label), ["2029년 7월", "9월", "11월", "2030년 1월", "3월", "5월"]);
  assert.deepEqual(timeTicks("2010-06-28", "2030-06-28").map(tick => tick.label), ["2015년", "2020년", "2025년", "2030년"]);
  assert.deepEqual(timeTicks("1954-07-01", "2030-06-28").map(tick => tick.label), ["1960년", "1980년", "2000년", "2020년"]);
  assert.equal(timeTicks("2025-06-28", "2030-06-28").length, 5);
});

test("글자와 계산", () => {
  assert.equal(formatValue(1234.5, 2), "1,234.50");
  assert.equal(dayFull("2030-06-05"), "2030년 6월 5일");
  assert.equal(dayFull("2030-06-01", true), "2030년 6월");
  assert.equal(quietText(12), "12일째 새 값이 없어요");
  assert.equal(hasThinned("2010-01-01", "2025-06-28"), true);
  assert.equal(hasThinned("2029-01-01", "2025-06-28"), false);
  assert.equal(hasThinned("2010-01-01", null), false);
  assert.equal(exchanged(100, 1100, 1), 110000);
  assert.equal(exchanged(10000, 900, 100), 90000);
  assert.equal(yearInterest(1_000_000, 3.5), 35000);
  assert.equal(Math.round(pricedNow(1_000_000, 2.5)), 1_025_000);
});

test("개념 화면은 이어지는 시리즈 하나로 간다", () => {
  assert.equal(seriesOfConcept("exchange-rates")?.id, "USD_KRW");
  assert.equal(seriesOfConcept("interest-rates")?.id, "US_EFFR");
  assert.equal(seriesOfConcept("bond-price-yield")?.id, "US_T10Y");
  assert.equal(seriesOfConcept("yield-curve-reading")?.id, "US_T10Y2Y");
  assert.equal(seriesOfConcept("inflation-prices")?.id, "US_CPI_YOY");
  assert.equal(seriesOfConcept("compound-interest"), undefined);
});
