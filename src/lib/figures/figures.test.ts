import assert from "node:assert/strict";
import { test } from "node:test";
import { CONCEPT_FIGURES } from "../../content/conceptFigures.ts";
import { bondPrice } from "./bond.ts";
import { marketBuy, ASKS } from "./book.ts";
import { dailyPath } from "./daily.ts";
import { dayName } from "./days.ts";
import { buyingPower } from "./economy.ts";
import { fixed, formatValue, initialVals, man, niceStep, trim } from "./format.ts";
import { grown } from "./growth.ts";
import { describeFigure, FAMILIES, modelOf } from "./index.ts";
import { mixedVol } from "./mix.ts";
import { breakEven, optionProfit } from "./payoff.ts";
import { needed } from "./recover.ts";
import { withheld } from "./tax.ts";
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
