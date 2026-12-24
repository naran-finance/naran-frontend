import { test } from "node:test";
import assert from "node:assert/strict";
import { hourLabel, scheduleLabel } from "./mailFrequency.ts";

test("받는 요일과 시각을 한 줄로 적는다", () => {
  assert.equal(scheduleLabel("DAILY", 20), "매일 오후 8시");
  assert.equal(scheduleLabel("THREE_A_WEEK", 7), "월, 수, 금요일 오전 7시");
  assert.equal(scheduleLabel("WEEKLY", null), "월요일");
  // 간격이 없는 메일은 월요일에만 오는 주간 리포트다.
  assert.equal(scheduleLabel(null, 8), "월요일 오전 8시");
});

test("낮 12시는 오후 12시다", () => {
  assert.equal(hourLabel(12), "오후 12시");
  assert.equal(hourLabel(11), "오전 11시");
});
