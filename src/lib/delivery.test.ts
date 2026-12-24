import { test } from "node:test";
import assert from "node:assert/strict";
import { createActivity } from "./apiActivity.ts";
import { revealAfter } from "./bakedCover.ts";
import { createDelivery } from "./delivery.ts";
import type { Sending } from "./readRetry.ts";
import { createSlowReads } from "./slowReads.ts";

const NETWORK = { status: 0, code: "NETWORK" };
const TIMEOUT = { status: 0, code: "TIMEOUT" };
const TERM = "/glossary/terms/per";

/** 정해 둔 결과를 차례로 돌려주는 가짜 전송. undefined는 성공이다. 보낼 때와 쉴 때마다 요청 형편을 적는다. */
function fake(sending: Sending, results: unknown[]) {
  const activity = createActivity(() => 1);
  const heard: string[] = [];
  const during: { waiting: boolean; unreachable: boolean }[] = [];
  const note = () => { during.push({ waiting: activity.state().waitingSince !== null, unreachable: activity.state().unreachable }); };
  let sent = 0;
  const deliver = createDelivery(sending, async () => {
    note();
    const result = results[sent];
    sent += 1;
    if (result) throw result;
    return "답";
  }, {
    activity, slow: createSlowReads(), heard: data => { heard.push(data); }, rest: async () => { note(); },
  });
  return { deliver, activity, heard, during, sent: () => sent };
}

/** 앱이 화면 틀은 그렸고 불러오는 표시는 없는, 가림막이 가장 먼저 걷히기 쉬운 때 */
const cover = (run: ReturnType<typeof fake>, mainLoaded: boolean) => {
  const state = run.activity.state();
  return revealAfter(TERM, { heading: true, lost: false, busy: false, pending: state.waitingSince !== null, mainLoaded, unreachable: state.unreachable, overdue: true });
};

test("다시 보내 성공한 요청의 응답은 한 번만 들린다", async () => {
  for (const failure of [NETWORK, TIMEOUT]) {
    const run = fake({}, [failure]);
    assert.equal(await run.deliver(), "답");
    assert.equal(run.sent(), 2);
    assert.deepEqual(run.heard, ["답"]);
  }
});

test("다시 보내지 않은 요청도 한 번 들리고, 실패한 요청은 들리지 않는다", async () => {
  const once = fake({ method: "POST" }, []);
  await once.deliver();
  assert.deepEqual(once.heard, ["답"]);
  const failed = fake({}, [NETWORK, TIMEOUT]);
  await assert.rejects(failed.deliver(), error => error === TIMEOUT);
  assert.equal(failed.sent(), 2);
  assert.deepEqual(failed.heard, []);
});

test("쉬는 동안과 다시 보내는 동안에도 기다리는 요청이 있다고 알려 정적 본문이 먼저 걷히지 않는다", async () => {
  const run = fake({}, [NETWORK]);
  const seen: (number | null)[] = [];
  run.activity.subscribe(() => { if (run.heard.length === 0) seen.push(cover(run, false)); });
  await run.deliver();
  // 첫 전송, 쉬는 동안, 두 번째 전송
  assert.deepEqual(run.during, Array(3).fill({ waiting: true, unreachable: false }));
  assert.deepEqual(seen, [null]);
});

test("다시 보내 성공하면 정적 본문이 걷히고, 끝내 닿지 못하면 남는다", async () => {
  const back = fake({}, [TIMEOUT]);
  await back.deliver();
  assert.deepEqual(back.activity.state(), { waitingSince: null, answeredAt: 1, unreachable: false });
  assert.notEqual(cover(back, true), null);
  assert.notEqual(cover(back, false), null);

  const down = fake({}, [NETWORK, NETWORK]);
  await assert.rejects(down.deliver());
  assert.equal(down.activity.state().waitingSince, null);
  assert.equal(down.activity.state().unreachable, true);
  assert.equal(cover(down, false), null);
});

test("서버의 오류 응답은 답으로 치고, 관문 오류와 취소는 따로 센다", async () => {
  const after = async (failure: unknown) => {
    const run = fake({}, [failure]);
    await assert.rejects(run.deliver());
    assert.equal(run.sent(), 1);
    return run.activity.state();
  };
  assert.equal((await after({ status: 404, code: "NOT_FOUND" })).answeredAt, 1);
  assert.equal((await after({ status: 503, code: "UNKNOWN" })).unreachable, true);
  assert.deepEqual(await after(new DOMException("그만", "AbortError")), { waitingSince: null, answeredAt: null, unreachable: false });
});
