import { test } from "node:test";
import assert from "node:assert/strict";
import { aboutWon, ceilWon, comma, floorTen, floorWon, percent, readMonths, readWon, round, won } from "./money.ts";

test("원 미만과 10원 미만을 버린다", () => {
  assert.equal(floorWon(97_500.9), 97_500);
  assert.equal(floorWon(0.999), 0);
  assert.equal(floorTen(1_365), 1_360);
  assert.equal(floorTen(9.9), 0);
  assert.equal(floorTen(42_000), 42_000);
});

test("계산 찌꺼기 때문에 1원이 빠지지 않는다", () => {
  // 0.1 + 0.2는 0.30000000000000004, 1.1 × 3은 3.3000000000000003이다.
  assert.equal(floorWon((0.1 + 0.2) * 10), 3);
  assert.equal(floorWon(1_000_000 * 0.07 * (12 / 12)), 70_000);
  assert.equal(floorWon(10_000_000 * 0.029 * (6 / 12)), 145_000);
  assert.equal(floorTen(300_000 * 0.14 * 1.1 / 1.1), 42_000);
  assert.equal(ceilWon(833_333.0000000001), 833_333);
  assert.equal(ceilWon(833_333.2), 833_334);
});

test("아주 큰 값과 숫자가 아닌 값", () => {
  assert.equal(floorWon(1_000_000_000_000 * 0.035), 35_000_000_000);
  assert.equal(floorWon(Number.NaN), 0);
  assert.equal(floorTen(Number.POSITIVE_INFINITY), 0);
  assert.equal(round(Number.NaN), 0);
});

test("쉼표와 소수", () => {
  assert.equal(comma(1_234_567), "1,234,567");
  assert.equal(comma(0), "0");
  assert.equal(comma(-1_500), "−1,500");
  assert.equal(comma(1402.45, 2), "1,402.45");
  assert.equal(comma(3.5, 2), "3.5");
  assert.equal(comma(3, 2), "3");
  assert.equal(comma(-0.001, 2), "0");
  assert.equal(won(253_800), "253,800원");
  assert.equal(percent(15.4), "15.4%");
  assert.equal(percent(42.857142), "42.86%");
  assert.equal(percent(0.25, 4), "0.25%");
});

test("금액을 우리말 단위로 읽는다", () => {
  assert.equal(readWon(3_000_000), "300만 원");
  assert.equal(readWon(100_000_000), "1억 원");
  assert.equal(readWon(123_456_789), "1억 2,345만 6,789원");
  assert.equal(readWon(120_000_000), "1억 2,000만 원");
  assert.equal(readWon(9_500), "9,500원");
  assert.equal(readWon(10_000), "1만 원");
  assert.equal(readWon(0), "0원");
  assert.equal(readWon(1_000_000_000_000), "1조 원");
  assert.equal(readWon(1_250_000_050_000), "1조 2,500억 5만 원");
  assert.equal(readWon(-25_000), "−2만 5,000원");
  assert.equal(readWon(Number.NaN), "");
});

test("문장에 넣는 어림 금액", () => {
  assert.equal(aboutWon(96_480), "96,480원");
  assert.equal(aboutWon(24_366_023), "2,437만 원");
  assert.equal(aboutWon(1_161_999), "116만 원");
  assert.equal(aboutWon(45_000_000), "4,500만 원");
  assert.equal(aboutWon(125_380_400_000), "1,253억 8,000만 원");
});

test("개월 수 읽기", () => {
  assert.equal(readMonths(1), "1개월");
  assert.equal(readMonths(12), "1년");
  assert.equal(readMonths(30), "2년 6개월");
  assert.equal(readMonths(600), "50년");
});

test("아주 큰 수도 자릿수를 모두 적는다", () => {
  assert.equal(comma(1e21), "1,000,000,000,000,000,000,000");
  assert.equal(won(2 ** 80), "1,208,925,819,614,629,174,706,176원");
  assert.ok(!readWon(1e27).includes("e"));
});
