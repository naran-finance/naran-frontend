import assert from "node:assert/strict";
import { test } from "node:test";
import { CONCEPT_FIGURES } from "../../content/conceptFigures.ts";
import { bondPrice, lendingReturn, modifiedDuration, priceChange } from "./bond.ts";
import { impactCost, marketBuy, ASKS } from "./book.ts";
import { basisOf, dailyPath, rolled, timeValue } from "./daily.ts";
import { dayName } from "./days.ts";
import { buyingPower } from "./economy.ts";
import { eok, fixed, formatValue, initialVals, man, niceStep, trim, wonMan } from "./format.ts";
import { afterFee, grown } from "./growth.ts";
import { describeFigure, FAMILIES, modelOf } from "./index.ts";
import { creditState, wipeout } from "./margin.ts";
import { protectedOf, yearly } from "./market.ts";
import { mixedVol, spreadVol } from "./mix.ts";
import { dividendYield, gapRate, timesOf } from "./multiple.ts";
import { breakEven, elsReturn, optionProfit, sameMoney, shortProfit } from "./payoff.ts";
import { needed } from "./recover.ts";
import { exitCost, outcome } from "./spread.ts";
import { claimsOf, ownersShare } from "./statement.ts";
import { afterTaxRate, withheld } from "./tax.ts";
import type { Scene } from "./types.ts";

const near = (actual: number, expected: number, tolerance = 0.01) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

test("숫자를 적는 법", () => {
  assert.equal(fixed(1234567), "1,234,567");
  assert.equal(trim(3.2), "3.2");
  assert.equal(trim(3.04, 1), "3");
  assert.equal(trim(-0.01, 1), "0");
  assert.equal(man(846), "846만 원");
  assert.equal(man(10000), "1억 원");
  assert.equal(man(12345), "1억 2,345만 원");
  assert.equal(formatValue("hour", 9 * 60 + 5), "09:05");
  assert.equal(formatValue("pp", 0.25), "+0.25%p");
  assert.equal(niceStep(100, 4), 25);
  assert.equal(wonMan(2_625_000), "262만 5,000원");
  assert.equal(wonMan(960_000), "96만 원");
  assert.equal(wonMan(9_500), "9,500원");
  assert.equal(eok(7.5), "7.5억 원");
  assert.equal(formatValue("eok", 150), "150억 원");
});

test("낙폭과 회복: 본문의 숫자와 같다", () => {
  near(needed(20), 25);
  near(needed(50), 100);
  near(needed(40), 66.67);
});

test("복리: 연 6%의 10년, 20년, 30년 배수", () => {
  near(grown(6, 10), 1.79);
  near(grown(6, 20), 3.21);
  near(grown(6, 30), 5.74);
});

test("두 자산의 상관: 섞은 것의 흔들림", () => {
  near(mixedVol(0.5, 20, 20, 1), 20);
  near(mixedVol(0.5, 20, 20, -1), 0);
  near(mixedVol(0.5, 20, 20, 0), 14.14);
  // 숫자 실험의 처음 값: 가 60%(변동성 20%), 나 40%(6%), 상관 0.1
  near(mixedVol(0.6, 20, 6, 0.1), 12.47);
});

test("채권: 시장금리가 표면금리와 같으면 액면, 오르면 싸진다", () => {
  near(bondPrice(1000, 3, 10, 3), 1000, 0.001);
  near(bondPrice(1000, 3, 10, 4), 918.89);
  assert.ok(bondPrice(1000, 3, 10, 2) > 1000);
});

test("옵션: 확인 문제의 손익분기 107,500원", () => {
  assert.equal(breakEven("call", 105000, 2500), 107500);
  assert.equal(optionProfit("call", "buy", 105000, 2500, 100000), -2500);
  assert.equal(optionProfit("call", "buy", 105000, 2500, 110000), 2500);
  assert.equal(optionProfit("call", "sell", 105000, 2500, 110000), -2500);
  assert.equal(optionProfit("put", "buy", 105000, 2500, 100000), 2500);
  assert.equal(breakEven("put", 105000, 2500), 102500);
});

test("레버리지의 하루하루: 10% 오르고 9.09% 내리면 2배 상품은 98.2", () => {
  const moves = [10, -100 / 11];
  near(dailyPath(moves, 1)[2], 100);
  near(dailyPath(moves, 2)[2], 98.18);
});

test("호가창: 시장가 400주는 평균 10,115원", () => {
  const { fills, average, filled } = marketBuy(ASKS, 400);
  assert.deepEqual(fills, [{ price: 10110, qty: 200 }, { price: 10120, qty: 200 }]);
  assert.equal(average, 10115);
  assert.equal(filled, 400);
  assert.equal(marketBuy(ASKS, 5000).filled, 1000);
});

test("달력: 금요일 신청은 주말을 건너뛴다", () => {
  assert.equal(dayName(0), "월요일");
  assert.equal(dayName(5), "다음 주 월요일");
  assert.equal(dayName(7), "다음 주 수요일");
});

test("물가: 2%로 10년이면 살 수 있는 양은 82%", () => {
  near(buyingPower(2, 10) * 100, 82.03);
  near(buyingPower(1, 10) * 100, 90.53);
  near(buyingPower(3, 10) * 100, 74.41);
  near(buyingPower(4, 10) * 100, 67.56);
});

test("이자와 배당의 세금: 100만 원에서 154,000원을 뗀다", () => {
  const cut = withheld(1_000_000);
  near(cut.income + cut.local, 154000);
  near(cut.net, 846000);
});

test("결과의 폭: 기간이 길수록 가운데 값도 폭도 커진다", () => {
  const short = outcome(7, 18, 3);
  const long = outcome(7, 18, 20);
  near(short.center, 1.225, 0.001);
  assert.ok(short.low < 1 && short.high > short.center && short.bad < short.low);
  assert.ok(long.high - long.low > short.high - short.low);
  near(outcome(3, 0, 5).low, outcome(3, 0, 5).high, 1e-9);
});

test("팔 때 드는 비용: 호가 틈의 절반에 주문이 밀어내는 몫을 더한다", () => {
  near(exitCost(5000, 2_000_000, 0.05), 0.075, 0.0001);
  near(exitCost(5000, 5000, 0.6), 1.3, 0.0001);
  near(impactCost(5000, 200_000), 0.158, 0.001);
  // 나흘에 나누면 하루치가 4분의 1이 되어 비용은 절반
  near(impactCost(5000 / 4, 200_000), impactCost(5000, 200_000) / 2, 1e-9);
});

test("보수: 해마다 1%를 떼면 30년 뒤 차이가 크다", () => {
  near(afterFee(6, 0, 30), grown(6, 30), 1e-9);
  near(afterFee(6, 1, 30), 4.25);
  near(afterFee(6, 0.1, 30), 5.57);
});

test("여러 종목에 나누기: 흔들림은 줄지만 함께 움직이는 몫은 남는다", () => {
  near(spreadVol(1, 30, 0.3), 30);
  near(spreadVol(20, 30, 0.3), 17.36);
  assert.ok(spreadVol(1000, 30, 0.3) > 30 * Math.sqrt(0.3) - 0.01);
});

test("듀레이션: 만기가 길수록 크고, 금리가 오르면 값이 내린다", () => {
  near(modifiedDuration(3, 3), 2.83);
  near(modifiedDuration(3, 10), 8.53);
  near(modifiedDuration(3, 20), 14.86);
  near(priceChange(3, 10, 1), -8.11);
  near(priceChange(3, 10, -1), 8.98);
  near(priceChange(3, 10, 0), 0, 1e-9);
});

test("신용위험: 못 갚는 곳이 늘면 높은 금리가 깎여 나간다", () => {
  near(lendingReturn(7, 0, 40), 7);
  near(lendingReturn(7, 5, 40), 3.65);
  near(lendingReturn(7, 10, 40), 0.3);
});

test("선물과 옵션: 같은 돈으로 잡는 크기, 베이시스, 롤오버, 시간 가치", () => {
  assert.deepEqual(sameMoney(1000, 5, 10, 2.5), { spot: 50, futures: 500, option: 1000 });
  near(basisOf(30, 60, 1.8), 0.9);
  assert.equal(basisOf(0, 60, 1.8), 0);
  near(rolled(12, 0.5), 94.19);
  near(timeValue(30, 60, 2500), 1767.77);
  assert.equal(timeValue(0, 60, 2500), 0);
});

test("조건이 붙은 상품과 공매도: 본문의 손익과 같다", () => {
  assert.equal(elsReturn(60, 60, 20), 20);
  assert.equal(elsReturn(55, 60, 20), -45);
  assert.equal(shortProfit(10000, 7000, 100), 300_000);
  assert.equal(shortProfit(10000, 15000, 100), -500_000);
  assert.equal(shortProfit(10000, 30000, 100), -2_000_000);
  // 확인 문제: 20,000원에 50주를 공매도하고 26,000원에 갚으면 30만 원 손실
  assert.equal(shortProfit(20000, 26000, 50), -300_000);
});

test("신용거래: 500만 원에 500만 원을 빌렸을 때", () => {
  assert.deepEqual(creditState(500, 500, -20), { worth: 800, left: 300, onMine: -40, ratio: 160 });
  assert.deepEqual(creditState(500, 500, -30), { worth: 700, left: 200, onMine: -60, ratio: 140 });
  assert.equal(wipeout(2), 50);
  assert.equal(wipeout(10), 10);
});

test("주가를 견주는 배수와 괴리율", () => {
  assert.equal(timesOf(7200, 600), 12);
  near(timesOf(7200, 5000), 1.44);
  near(dividendYield(500, 20000), 2.5);
  near(gapRate(10100, 10000), 1);
  near(gapRate(9900, 10000), -1);
});

test("주주와 채권자: 남는 몫과 받는 차례", () => {
  assert.deepEqual(ownersShare(100, 20, 25), { tax: 20, left: 60 });
  assert.deepEqual(ownersShare(30, 20, 25), { tax: 2.5, left: 7.5 });
  assert.deepEqual(ownersShare(10, 20, 25), { tax: 0, left: -10 });
  assert.deepEqual(claimsOf(150, 100), { lender: 100, owner: 50 });
  assert.deepEqual(claimsOf(60, 100), { lender: 60, owner: 0 });
});

test("보호 한도와 약속의 크기", () => {
  assert.deepEqual(protectedOf(15000), { safe: 10000, over: 5000 });
  assert.deepEqual(protectedOf(7500), { safe: 7500, over: 0 });
  near(yearly(3), 42.58);
  near(afterTaxRate(3.2), 2.7072, 0.0001);
});

const kinds: Scene["kind"][] = ["plot", "rows", "book", "days", "flow", "candle", "dots"];
const sayable = (sentence: string) => sentence.length >= 10 && !/NaN|undefined|Infinity|null/.test(sentence);

test("그림 표: 모든 그림이 계산을 찾고, 한 문장과 표가 있다", () => {
  for (const [slug, entry] of Object.entries(CONCEPT_FIGURES)) {
    assert.ok(/^[a-z0-9-]+$/.test(slug), slug);
    assert.ok(entry.title.length > 0 && entry.point.length > 0, `${slug}: 제목과 한 문장`);
    assert.ok(/요\.$/.test(entry.point), `${slug}: 한 문장은 해요체로 끝난다`);
    assert.ok(!/·/.test(entry.title + entry.point + (entry.note ?? "")), `${slug}: 가운뎃점을 쓰지 않는다`);
    assert.ok(modelOf(entry.model), `${slug}: 계산 ${entry.model}`);
    assert.ok(kinds.includes(entry.scene), `${slug}: 틀 ${entry.scene}`);
    const view = describeFigure(entry);
    assert.ok(view, slug);
    assert.equal(view.scene.kind, entry.scene, `${slug}: 표에 적은 틀과 계산이 돌려준 틀`);
    assert.ok(sayable(view.sentence), `${slug}: ${view.sentence}`);
    assert.ok(view.table.head.length > 1 && view.table.rows.length > 0, `${slug}: 표`);
    for (const row of view.table.rows) assert.equal(row.length, view.table.head.length, `${slug}: 표의 칸 수`);
  }
});

test("그림 표: 만지는 것을 끝에서 끝까지 옮겨도 문장과 표가 나온다", () => {
  for (const [slug, entry] of Object.entries(CONCEPT_FIGURES)) {
    const model = modelOf(entry.model);
    assert.ok(model);
    const first = initialVals(entry.params, entry.controls);
    for (const control of entry.controls ?? []) {
      const ends: (number | string)[] = control.type === "range" ? [control.min, control.max] : control.type === "step" ? Array.from({ length: control.max + 1 }, (_, index) => index) : control.options.map(option => option.value);
      if (control.type === "range") {
        assert.ok(control.min < control.max && control.value >= control.min && control.value <= control.max, `${slug}.${control.key}: 처음 값이 범위 안`);
        assert.ok(formatValue(control.fmt, control.value).length > 0);
      }
      const seen = new Set<string>();
      for (const value of ends) {
        const view = model({ ...first, [control.key]: value });
        assert.ok(sayable(view.sentence), `${slug}.${control.key}=${value}: ${view.sentence}`);
        assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(view.table)), `${slug}.${control.key}=${value}: 표`);
        seen.add(view.sentence + JSON.stringify(view.scene));
      }
      assert.ok(seen.size > 1, `${slug}.${control.key}: 값을 바꾸면 그림이나 문장이 바뀐다`);
    }
  }
});

test("계산 묶음의 목록이 화면 쪽 목록과 같다", async () => {
  const { readFileSync } = await import("node:fs");
  const loaders = readFileSync(new URL("../../components/figures/load.ts", import.meta.url), "utf8");
  const listed = [...loaders.matchAll(/^\s+(\w+): \(\) => import\(/gm)].map(match => match[1]).sort();
  assert.deepEqual(listed, Object.keys(FAMILIES).sort());
});
