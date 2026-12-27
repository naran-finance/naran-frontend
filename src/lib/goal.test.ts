import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_GOAL, FIRST_STEP, FOCUS_OPTIONS, WEEKLY_OPTIONS, focusLabel, parseSkipped, withSkipped } from "./goal.ts";

test("건너뛴 회원 목록은 문자열 배열만 받아들인다", () => {
  assert.deepEqual(parseSkipped(null), []);
  assert.deepEqual(parseSkipped("깨진 값"), []);
  assert.deepEqual(parseSkipped('{"a":1}'), []);
  assert.deepEqual(parseSkipped('["u1", 3, "", null, "u2"]'), ["u1", "u2"]);
});

test("건너뛴 회원은 한 번만 적고 오래된 것부터 버린다", () => {
  assert.deepEqual(withSkipped([], "u1"), ["u1"]);
  const same = ["u1", "u2"];
  assert.equal(withSkipped(same, "u1"), same);
  assert.deepEqual(withSkipped(["u1", "u2", "u3"], "u4", 3), ["u2", "u3", "u4"]);
  assert.deepEqual(withSkipped(["u1"], ""), ["u1"]);
});

test("기본 목표는 고를 수 있는 값 안에 있다", () => {
  assert.ok(WEEKLY_OPTIONS.some(option => option.value === DEFAULT_GOAL.weeklyDays));
  assert.ok(FOCUS_OPTIONS.some(option => option.value === DEFAULT_GOAL.focus));
  assert.deepEqual(WEEKLY_OPTIONS.map(option => option.value), [3, 5, 7]);
});

test("목적의 짧은 이름", () => {
  assert.equal(focusLabel("BASICS"), "금융 기초");
  assert.equal(focusLabel("CERT"), "투운사 시험 준비");
  assert.equal(focusLabel("LAB"), "차트 판단 연습");
  assert.equal(focusLabel("NEWS"), "경제 뉴스 이해");
});

test("목표마다 첫 행동은 서로 다른 화면 하나다", () => {
  const paths = FOCUS_OPTIONS.map(option => FIRST_STEP[option.value].to);
  assert.equal(new Set(paths).size, FOCUS_OPTIONS.length);
});
