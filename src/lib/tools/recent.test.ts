import { test } from "node:test";
import assert from "node:assert/strict";
import { RECENT_LIMIT, emptyMemory, keepValues, opened, readMemory } from "./recent.ts";

test("깨진 글자와 모르는 모양은 빈 기록으로 본다", () => {
  assert.deepEqual(readMemory(null), emptyMemory());
  assert.deepEqual(readMemory("{깨짐"), emptyMemory());
  assert.deepEqual(readMemory("[1,2]"), emptyMemory());
  assert.deepEqual(readMemory(JSON.stringify({ recent: "x", last: [] })), emptyMemory());
});

test("주소로 쓸 수 없는 이름과 너무 긴 값은 버린다", () => {
  const memory = readMemory(JSON.stringify({
    recent: ["loan-repayment", "../etc", 3, "loan-repayment", "savings-interest"],
    last: { "loan-repayment": "amount=1", "<b>": "x=1", "savings-interest": "", "deposit-interest": "a".repeat(900) },
  }));
  assert.deepEqual(memory, { recent: ["loan-repayment", "savings-interest"], last: { "loan-repayment": "amount=1" } });
});

test("연 계산기는 맨 앞으로 오고 오래된 것은 밀려난다", () => {
  let memory = emptyMemory();
  for (const id of ["a", "b", "c", "d", "e", "f", "g", "b"]) memory = opened(memory, id);
  assert.deepEqual(memory.recent, ["b", "g", "f", "e", "d", "c"]);
  assert.equal(memory.recent.length, RECENT_LIMIT);
  assert.deepEqual(opened(memory, "Bad Id"), memory);
});

test("마지막 값은 계산기마다 따로 두고, 처음 값으로 돌아가면 지운다", () => {
  let memory = keepValues(emptyMemory(), "loan-repayment", "amount=200000000&rate=4&months=240");
  memory = keepValues(memory, "savings-interest", "monthly=500000");
  assert.deepEqual(Object.keys(memory.last), ["loan-repayment", "savings-interest"]);
  memory = keepValues(memory, "loan-repayment", "");
  assert.deepEqual(memory.last, { "savings-interest": "monthly=500000" });
  // 저장했다가 다시 읽어도 같다.
  assert.deepEqual(readMemory(JSON.stringify(memory)), memory);
});
