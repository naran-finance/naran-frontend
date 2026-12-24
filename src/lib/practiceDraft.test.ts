import assert from "node:assert/strict";
import { test } from "node:test";
import type { CertGradedItem } from "../api/types";
import { BLANK, fitToSet, parseDraft, resumable, withGraded, worthKeeping, type PracticeDraft } from "./practiceDraft.ts";

const item = (questionId: string, correct = true) => ({ questionId, correct }) as CertGradedItem;
const draft: PracticeDraft = {
  owner: "u1",
  search: "subject=S1",
  seed: 77,
  set: "S1|ALL|ALL|ALL|10|77|1",
  progress: { index: 2, answers: { q1: "a", q2: "b", q3: "c" }, graded: { q1: item("q1"), q2: item("q2", false) }, finished: false, saved: true },
};
const raw = JSON.stringify(draft);

test("적어 둔 풀이를 그대로 되살린다", () => {
  assert.deepEqual(parseDraft(raw, "u1"), draft);
});

test("다른 회원의 풀이는 읽지 않고, 로그인하지 않고 풀던 것은 로그인한 뒤에도 읽는다", () => {
  assert.equal(parseDraft(raw, "u2"), null);
  assert.equal(parseDraft(raw, null), null);
  const guest = JSON.stringify({ ...draft, owner: null });
  assert.equal(parseDraft(guest, "u2")?.progress.index, 2);
  assert.equal(parseDraft(guest, null)?.progress.index, 2);
});

test("없거나 깨진 값은 버린다", () => {
  for (const broken of [null, "{", "null", "[]", "3", '{"owner":null}', JSON.stringify({ ...draft, seed: "77" }), JSON.stringify({ ...draft, progress: { ...draft.progress, index: -1 } })]) {
    assert.equal(parseDraft(broken, "u1"), null);
  }
  const odd = parseDraft(JSON.stringify({ ...draft, progress: { ...draft.progress, answers: { q1: 3, q2: "b" }, graded: { q1: 1, q2: item("q2") } } }), "u1");
  assert.deepEqual(odd?.progress.answers, { q2: "b" });
  assert.deepEqual(Object.keys(odd?.progress.graded ?? {}), ["q2"]);
});

test("손대지 않은 묶음은 남기지 않는다", () => {
  assert.equal(worthKeeping(BLANK), false);
  assert.equal(worthKeeping({ ...BLANK, index: 1 }), true);
  assert.equal(worthKeeping({ ...BLANK, answers: { q1: "a" } }), true);
});

test("끝낸 묶음은 뒤로 돌아왔을 때만 되살린다", () => {
  const done = { ...draft, progress: { ...draft.progress, finished: true } };
  assert.equal(resumable(draft, false), true);
  assert.equal(resumable(done, false), false);
  assert.equal(resumable(done, true), true);
});

test("받은 문제에 없는 답은 빼고 자리를 묶음 안으로 맞춘다", () => {
  const fitted = fitToSet({ ...draft.progress, index: 9, finished: true }, [{ id: "q2" }, { id: "q9" }]);
  assert.deepEqual(fitted, { index: 1, answers: { q2: "b" }, graded: { q2: item("q2", false) }, finished: true, saved: true });
  // 채점한 문제가 하나도 남지 않으면 보여 줄 결과가 없다.
  assert.equal(fitToSet({ ...draft.progress, finished: true }, [{ id: "q9" }]).finished, false);
});

test("채점한 답을 더하고, 계정에 없는 답이 섞이면 저장했다고 하지 않는다", () => {
  const first = withGraded(BLANK, [item("q1")], true);
  assert.equal(first.saved, true);
  assert.equal(withGraded(first, [item("q2")], true).saved, true);
  const guest = withGraded(BLANK, [item("q1")], false);
  const later = withGraded(guest, [item("q2")], true);
  assert.equal(later.saved, false);
  assert.deepEqual(Object.keys(later.graded), ["q1", "q2"]);
  assert.deepEqual(BLANK.graded, {});
});
