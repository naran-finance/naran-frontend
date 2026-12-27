import assert from "node:assert/strict";
import { test } from "node:test";
import { SLOW_AFTER_MS, createSlowReads } from "./slowReads.ts";

/** 손으로 돌리는 시계와, 바뀔 때마다 안내가 떴는지 적는 기록 */
function setup() {
  let now = 0;
  const timers = new Map<object, { at: number; run: () => void }>();
  const reads = createSlowReads({
    start: (run, ms) => {
      const id = {};
      timers.set(id, { at: now + ms, run });
      return id;
    },
    stop: id => { timers.delete(id as object); },
  });
  const seen: boolean[] = [];
  const unsubscribe = reads.subscribe(() => seen.push(reads.isSlow()));
  const pass = (ms: number) => {
    now += ms;
    for (const [id, timer] of timers) {
      if (timer.at > now) continue;
      timers.delete(id);
      timer.run();
    }
  };
  const ask = () => {
    const { promise, resolve, reject } = Promise.withResolvers<string>();
    return { done: reads.watch(promise), resolve, reject };
  };
  return { reads, seen, timers, unsubscribe, pass, ask };
}

test("4초 안에 끝난 요청에는 아무것도 띄우지 않는다", async () => {
  const { seen, timers, pass, ask } = setup();
  const one = ask();
  pass(SLOW_AFTER_MS - 1);
  one.resolve("답");
  assert.equal(await one.done, "답");
  pass(SLOW_AFTER_MS);
  assert.deepEqual(seen, []);
  assert.equal(timers.size, 0);
});

test("4초가 되면 뜨고 답이 오면 사라진다", async () => {
  const { reads, seen, pass, ask } = setup();
  const one = ask();
  pass(SLOW_AFTER_MS - 1);
  assert.equal(reads.isSlow(), false);
  pass(1);
  assert.equal(reads.isSlow(), true);
  one.resolve("답");
  await one.done;
  assert.deepEqual(seen, [true, false]);
});

test("실패해도 사라지고 오류는 그대로 전한다", async () => {
  const { reads, seen, timers, pass, ask } = setup();
  const late = ask();
  pass(SLOW_AFTER_MS);
  const quick = ask();
  const error = new Error("연결 실패");
  quick.reject(error);
  await assert.rejects(quick.done, reason => reason === error);
  assert.equal(reads.isSlow(), true);
  late.reject(error);
  await assert.rejects(late.done, reason => reason === error);
  assert.deepEqual(seen, [true, false]);
  assert.equal(timers.size, 0);
});

test("겹친 요청이 여럿이어도 한 번 뜨고, 늦은 요청이 모두 끝나야 사라진다", async () => {
  const { reads, seen, pass, ask } = setup();
  const one = ask();
  const two = ask();
  pass(SLOW_AFTER_MS);
  one.resolve("답");
  await one.done;
  assert.equal(reads.isSlow(), true);
  two.resolve("답");
  await two.done;
  assert.deepEqual(seen, [true, false]);
});

test("짧은 요청이 이어져도 시간을 합쳐 세지 않는다", async () => {
  const { seen, pass, ask } = setup();
  const one = ask();
  pass(3_000);
  const two = ask();
  one.resolve("답");
  await one.done;
  pass(3_000);
  two.resolve("답");
  await two.done;
  assert.deepEqual(seen, []);
});

test("구독을 끊으면 더 알리지 않는다", async () => {
  const { seen, unsubscribe, pass, ask } = setup();
  const one = ask();
  unsubscribe();
  pass(SLOW_AFTER_MS);
  one.resolve("답");
  await one.done;
  assert.deepEqual(seen, []);
});
