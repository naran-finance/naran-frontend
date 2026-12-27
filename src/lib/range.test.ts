import assert from "node:assert/strict";
import { test } from "node:test";
import { clampNote, toward } from "./range.ts";

test("범위 안의 값에는 알릴 말이 없다", () => {
  assert.equal(clampNote(5, 3, 30), null);
  assert.equal(clampNote(3, 3, 30), null);
  assert.equal(clampNote(30, 3, 30), null);
});

test("범위를 넘으면 넣을 수 있는 끝과 맞춘 값을 알린다", () => {
  assert.equal(clampNote(500, 3, 30), "30까지 넣을 수 있어요. 30으로 맞췄어요.");
  assert.equal(clampNote(1, 3, 30), "3부터 넣을 수 있어요. 3으로 맞췄어요.");
  assert.equal(clampNote(99, 55, 85), "85까지 넣을 수 있어요. 85로 맞췄어요.");
  assert.equal(clampNote(0, 0.2, 1.2), "0.2부터 넣을 수 있어요. 0.2로 맞췄어요.");
  assert.equal(clampNote(-4, 0, 1), "0부터 넣을 수 있어요. 0으로 맞췄어요.");
});

test("끝자리를 읽는 소리에 맞춰 조사를 고른다", () => {
  assert.deepEqual([0, 3, 6, 10, 100].map(toward), ["으로", "으로", "으로", "으로", "으로"]);
  assert.deepEqual([1, 2, 4, 5, 7, 8, 9, 0.5, 1.2].map(toward), ["로", "로", "로", "로", "로", "로", "로", "로", "로"]);
});
