import assert from "node:assert/strict";
import { test } from "node:test";
import { listedCourses, roundPhase } from "./landingPieces.ts";

test("맞힌 날까지 열리기 전에는 결과를 말하지 않고, 끝까지 열려야 무엇이었는지 밝힌다", () => {
  assert.equal(roundPhase(false, 0, 2, 13), "ASK");
  assert.equal(roundPhase(true, 0, 2, 13), "OPENING");
  assert.equal(roundPhase(true, 1.99, 2, 13), "OPENING");
  assert.equal(roundPhase(true, 2, 2, 13), "JUDGED");
  assert.equal(roundPhase(true, 12.9, 2, 13), "JUDGED");
  assert.equal(roundPhase(true, 13, 2, 13), "DONE");
});

test("예시 시세는 맞힌 날이 끝이라 바로 다 열린 것으로 본다", () => {
  assert.equal(roundPhase(true, 9.9, 10, 10), "OPENING");
  assert.equal(roundPhase(true, 10, 10, 10), "DONE");
});

test("목록에 나오는 과정만 센다", () => {
  assert.equal(listedCourses({ TRACK: 9, PATH: 1, ROADMAP: 6 }), 10);
  assert.equal(listedCourses({ ROADMAP: 6 }), null);
  assert.equal(listedCourses(undefined), null);
});
