import assert from "node:assert/strict";
import { test } from "node:test";
import { NETWORK_PAUSE_MS, RETRY_TIMEOUT_MS, pause, planRetry, withReadRetry, type Sending } from "./readRetry.ts";

const TIMEOUT = { status: 0, code: "TIMEOUT" };
const NETWORK = { status: 0, code: "NETWORK" };

/** 정해 둔 결과를 차례로 돌려주는 가짜 전송. undefined는 성공이다. */
function fake(sending: Sending, results: unknown[]) {
  const timeouts: (number | undefined)[] = [];
  const pauses: number[] = [];
  const run = withReadRetry(sending, async timeoutMs => {
    const result = results[timeouts.length];
    timeouts.push(timeoutMs);
    if (result) throw result;
    return "답";
  }, async ms => { pauses.push(ms); });
  return { run, timeouts, pauses };
}

test("읽기 요청이 시간 초과로 끝나면 30초를 기다리며 한 번 더 보낸다", async () => {
  for (const method of [undefined, "GET", "get", "HEAD"]) {
    const { run, timeouts, pauses } = fake({ method }, [TIMEOUT]);
    assert.equal(await run(), "답");
    assert.deepEqual(timeouts, [undefined, RETRY_TIMEOUT_MS]);
    assert.deepEqual(pauses, []);
  }
});

test("연결 실패는 잠깐 쉬고 한 번 더 보낸다", async () => {
  const { run, timeouts, pauses } = fake({}, [NETWORK]);
  assert.equal(await run(), "답");
  assert.deepEqual(timeouts, [undefined, RETRY_TIMEOUT_MS]);
  assert.deepEqual(pauses, [NETWORK_PAUSE_MS]);
});

test("두 번째도 실패하면 두 번째 오류로 끝난다", async () => {
  const { run, timeouts } = fake({}, [NETWORK, TIMEOUT]);
  await assert.rejects(run(), error => error === TIMEOUT);
  assert.equal(timeouts.length, 2);
});

test("쓰기 요청은 한 번만 보낸다", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "post"]) {
    for (const error of [TIMEOUT, NETWORK]) {
      const { run, timeouts } = fake({ method }, [error]);
      await assert.rejects(run(), reason => reason === error);
      assert.equal(timeouts.length, 1, method);
    }
  }
});

test("부른 쪽이 제한 시간을 정했으면 그 시간으로 한 번만 보낸다", async () => {
  for (const timeoutMs of [5_000, 0]) {
    const { run, timeouts } = fake({ timeoutMs }, [TIMEOUT]);
    await assert.rejects(run());
    assert.deepEqual(timeouts, [timeoutMs]);
  }
});

test("서버가 답한 오류와 취소한 요청은 다시 보내지 않는다", () => {
  assert.equal(planRetry({}, { status: 401, code: "SESSION_ENDED" }, false), null);
  assert.equal(planRetry({}, { status: 503, code: "UNKNOWN" }, false), null);
  assert.equal(planRetry({}, { status: 504, code: "TIMEOUT" }, false), null);
  assert.equal(planRetry({}, new DOMException("취소", "AbortError"), false), null);
  assert.equal(planRetry({}, undefined, false), null);
  assert.equal(planRetry({ signal: AbortSignal.abort() }, TIMEOUT, false), null);
});

test("같은 요청을 다시 불러도 재시도는 통틀어 한 번이다", async () => {
  const ended = { status: 401, code: "SESSION_ENDED" };
  const { run, timeouts } = fake({}, [TIMEOUT, ended, TIMEOUT]);
  await assert.rejects(run(), error => error === ended);
  await assert.rejects(run(), error => error === TIMEOUT);
  assert.equal(timeouts.length, 3);
});

test("재시도를 아직 안 썼으면 다시 부른 요청에 쓴다", async () => {
  const ended = { status: 401, code: "SESSION_ENDED" };
  const { run, timeouts } = fake({}, [ended, TIMEOUT]);
  await assert.rejects(run(), error => error === ended);
  assert.equal(await run(), "답");
  assert.equal(timeouts.length, 3);
});

test("쉬는 동안 취소하면 다시 보내지 않고 취소한 이유로 끝난다", async () => {
  const controller = new AbortController();
  let sent = 0;
  const run = withReadRetry({ signal: controller.signal }, async () => {
    sent += 1;
    setTimeout(() => controller.abort(), 5);
    throw NETWORK;
  });
  await assert.rejects(run(), { name: "AbortError" });
  assert.equal(sent, 1);
  await assert.rejects(pause(1, controller.signal), { name: "AbortError" });
});
