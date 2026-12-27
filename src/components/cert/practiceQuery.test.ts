import assert from "node:assert/strict";
import { test } from "node:test";
import { readPracticeQuery, withConditions } from "./practiceQuery.ts";

test("책갈피한 문제만 푸는 주소를 읽고, 섞어도 그대로다", () => {
  const params = new URLSearchParams("tab=practice&saved=1&page=2&seed=7");
  assert.equal(readPracticeQuery(params).saved, true);
  assert.equal(withConditions(params, {}).toString(), "tab=practice&saved=1");
  assert.equal(readPracticeQuery(new URLSearchParams("saved=yes")).saved, false);
});

test("다른 조건을 고르면 책갈피한 문제만 풀기를 푼다", () => {
  const params = new URLSearchParams("tab=practice&saved=1");
  assert.equal(withConditions(params, { subject: "S1" }).toString(), "tab=practice&subject=S1");
  assert.equal(withConditions(params, { unit: "ALL" }).toString(), "tab=practice");
});
