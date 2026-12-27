import { test } from "node:test";
import assert from "node:assert/strict";
import { monthsField, rateField, wonField } from "./shared.ts";
import { addLabel, added, caretAt, keptAfter, numberOf, sameNumber, tidyNumber, writeNumber } from "./typing.ts";

test("적는 동안 세 자리마다 쉼표를 찍는다", () => {
  assert.equal(tidyNumber("1", 0), "1");
  assert.equal(tidyNumber("1000", 0), "1,000");
  assert.equal(tidyNumber("1,0000", 0), "10,000");
  assert.equal(tidyNumber("123456789", 0), "123,456,789");
  assert.equal(tidyNumber("", 0), "");
});

test("숫자가 아닌 글자와 앞의 0은 버린다", () => {
  assert.equal(tidyNumber("12abc3원", 0), "123");
  assert.equal(tidyNumber("007", 0), "7");
  assert.equal(tidyNumber("0", 0), "0");
  assert.equal(tidyNumber("-500", 0), "500");
  // 금액 칸에는 소수점을 받지 않는다.
  assert.equal(tidyNumber("1.5", 0), "15");
});

test("소수는 정한 자리까지만 받고, 적는 중인 소수점은 남긴다", () => {
  assert.equal(tidyNumber("3.", 2), "3.");
  assert.equal(tidyNumber("3.5", 2), "3.5");
  assert.equal(tidyNumber("3.456", 2), "3.45");
  assert.equal(tidyNumber(".5", 2), "0.5");
  assert.equal(tidyNumber("1.2.3", 2), "1.23");
  assert.equal(tidyNumber("1234.5", 1), "1,234.5");
});

test("너무 긴 숫자는 13자리에서 끊는다", () => {
  assert.equal(tidyNumber("12345678901234567", 0), "1,234,567,890,123");
});

test("적힌 글의 값", () => {
  assert.equal(numberOf("1,234,567"), 1_234_567);
  assert.equal(numberOf("3."), 3);
  assert.equal(numberOf("0.05"), 0.05);
  assert.ok(Number.isNaN(numberOf("")));
  assert.ok(Number.isNaN(numberOf(".")));
});

test("값을 칸에 적는 글로 바꾼다", () => {
  assert.equal(writeNumber(10_000_000, 0), "10,000,000");
  assert.equal(writeNumber(3.5, 2), "3.5");
  assert.equal(writeNumber(0, 0), "0");
  assert.equal(writeNumber(Number.NaN, 0), "");
  assert.equal(numberOf(writeNumber(4.25, 2)), 4.25);
});

test("빈 값끼리는 같다", () => {
  assert.ok(sameNumber(Number.NaN, Number.NaN));
  assert.ok(sameNumber(3, 3));
  assert.ok(!sameNumber(3, Number.NaN));
});

test("쉼표를 다시 찍어도 커서는 고치던 자리에 있다", () => {
  // "1,234|567"에서 5 앞에 9를 넣어 "1,2349|567"이 됐다. 다시 찍으면 "12,349,567"이고 커서는 9 뒤다.
  const typed = "1,2349567";
  const kept = keptAfter(typed, 6);
  assert.equal(kept, 3);
  const tidy = tidyNumber(typed, 0);
  assert.equal(tidy, "12,349,567");
  assert.equal(caretAt(tidy, kept), 6);
  assert.equal(tidy.slice(0, 6), "12,349");
});

test("쉼표 바로 뒤에는 커서를 두지 않는다. 앞으로 지울 때는 그대로 둔다", () => {
  assert.equal(caretAt("1,234", 3), 1);
  assert.equal(caretAt("1,234", 3, true), 2);
  assert.equal(caretAt("1,234", 0), 5);
  assert.equal(caretAt("", 0), 0);
});

test("더하기 단추의 글과 더한 값", () => {
  const amount = wonField("amount", "맡기는 돈", 10_000_000);
  assert.equal(addLabel(amount, 1_000_000), "+100만");
  assert.equal(addLabel(amount, 10_000_000), "+1,000만");
  assert.equal(added(amount, 10_000_000, 1_000_000), 11_000_000);
  assert.equal(added(amount, Number.NaN, 1_000_000), 1_000_000);
  assert.equal(added(amount, amount.max, 1_000_000), amount.max);
  const months = monthsField("months", "기간", 12);
  assert.equal(addLabel(months, 6), "+6개월");
  assert.equal(addLabel(months, 12), "+1년");
  const rate = rateField("rate", "금리", 3, { adds: [0.5] });
  assert.equal(addLabel(rate, 0.5), "+0.5%");
  assert.equal(added(rate, 0.1, 0.2), 0.3);
});
