import { test } from "node:test";
import assert from "node:assert/strict";
import { check, formatLots, fromQuery, hasQuery, initialValues, isInitial, parseLots, problems, reading, settled, shown, toQuery, valueText } from "./fields.ts";
import { monthsField, rateField, wonField } from "./shared.ts";
import type { Field } from "./types.ts";

const FIELDS: Field[] = [
  wonField("amount", "맡기는 돈", 10_000_000),
  rateField("rate", "금리 (연)", 3),
  monthsField("months", "맡기는 기간", 12),
  { kind: "choice", id: "how", label: "이자 계산 방식", initial: "simple", options: [{ value: "simple", label: "단리" }, { value: "monthly", label: "월복리" }] },
  rateField("extra", "우대 금리", 0.5, { when: { id: "how", is: "monthly" } }),
];

test("처음 값 그대로면 주소에 아무것도 남기지 않는다", () => {
  const values = initialValues(FIELDS);
  assert.equal(isInitial(FIELDS, values), true);
  assert.equal(toQuery(FIELDS, values), "");
  // 남에게 보내는 링크에는 처음 값이어도 모두 적는다.
  assert.equal(toQuery(FIELDS, values, true), "amount=10000000&rate=3&months=12&how=simple&extra=0.5");
});

test("하나라도 바꾸면 모든 칸을 주소에 적고, 그 주소로 같은 값을 되살린다", () => {
  const values = { ...initialValues(FIELDS), amount: 123_456_789, rate: 3.75, how: "monthly" };
  const query = toQuery(FIELDS, values);
  assert.equal(query, "amount=123456789&rate=3.75&months=12&how=monthly&extra=0.5");
  assert.deepEqual(fromQuery(FIELDS, query), values);
  assert.equal(hasQuery(FIELDS, query), true);
  assert.equal(hasQuery(FIELDS, "utm_source=x"), false);
});

test("주소의 값이 없거나 숫자가 아니면 처음 값을 쓴다", () => {
  const values = fromQuery(FIELDS, "amount=abc&rate=&how=없는값&months=1e3&other=1");
  assert.deepEqual(values, initialValues(FIELDS));
  // 쉼표가 든 숫자는 읽는다.
  assert.equal(fromQuery(FIELDS, "amount=1%2C000%2C000").amount, 1_000_000);
});

test("범위를 벗어난 값은 그대로 두고 고치는 법을 알려 준다", () => {
  const values = fromQuery(FIELDS, "amount=0&rate=250&months=601");
  assert.equal(values.amount, 0);
  assert.deepEqual(problems(FIELDS, values), {
    amount: "1원부터 넣을 수 있어요. 1원 이상으로 고쳐 주세요.",
    rate: "100%까지 넣을 수 있어요. 100% 이하로 고쳐 주세요.",
    months: "600개월까지 넣을 수 있어요. 600개월 이하로 고쳐 주세요.",
  });
});

test("빈 칸, 소수 자리, 고르지 않은 값", () => {
  assert.equal(check(FIELDS[0], Number.NaN), "맡기는 돈을 넣어 주세요.");
  assert.equal(check(FIELDS[1], Number.NaN), "금리 (연)을 넣어 주세요.");
  assert.equal(check(FIELDS[0], 1_000.5), "소수점 없이 넣어 주세요.");
  assert.equal(check(FIELDS[1], 3.123), "소수 2자리까지 넣을 수 있어요.");
  assert.equal(check(FIELDS[1], 3.12), null);
  assert.equal(check(FIELDS[1], 0), null);
  assert.equal(check(FIELDS[0], 2_000_000_000_000), "1조 원까지 넣을 수 있어요. 1조 원 이하로 고쳐 주세요.");
  assert.equal(check(FIELDS[3], "x"), "목록에서 하나를 골라 주세요.");
  assert.equal(check(FIELDS[3], "monthly"), null);
});

test("숨은 칸은 잘못돼 있어도 막지 않고, 계산에는 처음 값을 넘긴다", () => {
  const values = { ...initialValues(FIELDS), extra: Number.NaN };
  assert.equal(shown(FIELDS[4], values), false);
  assert.deepEqual(problems(FIELDS, values), {});
  assert.equal(settled(FIELDS, values).extra, 0.5);
  // 칸이 보이면 잘못된 값을 알린다.
  assert.deepEqual(Object.keys(problems(FIELDS, { ...values, how: "monthly" })), ["extra"]);
});

test("숫자 칸 옆의 읽기", () => {
  const [amount, rate, months] = FIELDS;
  if (amount.kind !== "number" || rate.kind !== "number" || months.kind !== "number") throw new Error("숫자 칸이 아니다");
  assert.equal(reading(amount, 120_000_000), "1억 2,000만 원");
  assert.equal(reading(amount, 3_000_000), "300만 원");
  assert.equal(reading(amount, 5_000), "");
  assert.equal(reading(amount, Number.NaN), "");
  assert.equal(reading(months, 120), "10년");
  assert.equal(reading(months, 30), "2년 6개월");
  assert.equal(reading(months, 6), "");
  assert.equal(reading(rate, 3.5), "");
});

test("나눠 산 줄을 글자로 적고 다시 읽는다", () => {
  const lots = [{ price: 70_000, count: 10 }, { price: 60_000.5, count: 5 }];
  assert.equal(formatLots(lots), "70000x10-60000.5x5");
  assert.deepEqual(parseLots("70000x10-60000.5x5"), lots);
  assert.deepEqual(parseLots("x-70000x"), [{ price: Number.NaN, count: Number.NaN }, { price: 70_000, count: Number.NaN }]);
  // 열 줄까지만 읽는다.
  assert.equal(parseLots(Array.from({ length: 14 }, () => "1x1").join("-")).length, 10);
});

test("나눠 산 줄의 잘못된 값", () => {
  const field: Field = { kind: "lots", id: "lots", label: "산 기록", initial: "70000x10-60000x10", unit: "원", max: 1_000_000_000_000 };
  assert.equal(check(field, "70000x10-60000x10"), null);
  assert.equal(check(field, "x"), "산 가격과 수량을 한 줄 이상 넣어 주세요.");
  assert.equal(check(field, "70000x10-60000x"), "2번째 줄에 가격과 수량을 모두 넣어 주세요. 쓰지 않는 줄은 지워 주세요.");
  assert.equal(check(field, "70000x0"), "1번째 줄의 가격과 수량은 0보다 커야 해요.");
  // 빈 줄은 건너뛴다.
  assert.equal(check(field, "70000x10-x"), null);
  assert.equal(fromQuery([field], "lots=<script>").lots, field.initial);
  assert.equal(fromQuery([field], "lots=50000x3").lots, "50000x3");
});

test("칸의 값을 글로 적는다", () => {
  const [amount, rate, months, how] = FIELDS;
  assert.equal(valueText(amount, 10_000_000), "10,000,000원");
  assert.equal(valueText(rate, 3.5), "3.5%");
  assert.equal(valueText(months, 12), "12개월");
  assert.equal(valueText(how, "simple"), "단리");
  // 읽지 못한 값은 빈 글자다.
  assert.equal(valueText(amount, NaN), "");
  assert.equal(valueText(how, "없는 값"), "");
  assert.equal(valueText(amount, undefined), "");
  const lots: Field = { kind: "lots", id: "lots", label: "산 가격과 수량", initial: "70000x10-60000x5", unit: "원", max: 1_000_000_000 };
  assert.equal(valueText(lots, lots.initial), "70,000원에 10주, 60,000원에 5주");
  assert.equal(valueText(lots, "70000x-x5"), "");
});
