import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, beforeEach, mock, test } from "node:test";

// client.ts는 번들러가 푸는 모양(확장자 없는 가져오기, import.meta.env)으로 쓰여 있다. 노드가 그대로 읽게 두 가지만 맞춰 준다.
registerHooks({
  resolve: (specifier, context, next) => next(/^\.\.?\/.*\/[^./]+$|^\.\/[^./]+$/.test(specifier) ? `${specifier}.ts` : specifier, context),
  load: (url, context, next) => {
    const loaded = next(url, context);
    if (!url.endsWith("/api/client.ts")) return loaded;
    return { ...loaded, source: String(loaded.source).replaceAll("import.meta.env", "({ VITE_API_BASE_URL: \"/api\" })") };
  },
});
const { DEFAULT_TIMEOUT_MS, onResponse, request } = await import("./client.ts");

type Answer = Response | "끊김" | "답 없음";
const realFetch = globalThis.fetch;
let answers: Answer[] = [];
let sent: { method: string; url: string }[] = [];
let heard: { method: string; path: string; body: unknown }[] = [];
let stop = () => {};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
/** 기다리던 일이 모두 돌게 한다. */
const settle = async () => { for (let turn = 0; turn < 20; turn++) await Promise.resolve(); await new Promise(resolve => setImmediate(resolve)); };

beforeEach(() => {
  mock.timers.enable({ apis: ["setTimeout"] });
  answers = [];
  sent = [];
  heard = [];
  stop = onResponse((method, path, body) => heard.push({ method, path, body }));
  globalThis.fetch = ((url: string, init: RequestInit) => {
    sent.push({ method: init.method ?? "GET", url });
    const answer = answers.shift() ?? "답 없음";
    if (answer === "끊김") return Promise.reject(new TypeError("Failed to fetch"));
    if (answer !== "답 없음") return Promise.resolve(answer);
    return new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)));
  }) as typeof fetch;
});
afterEach(() => {
  stop();
  mock.timers.reset();
  globalThis.fetch = realFetch;
});

test("연결이 끊겨 다시 보낸 조회의 응답은 한 번만 들린다", async () => {
  answers = ["끊김", json({ ok: 1 })];
  const reading = request("/learning/summary?x=1");
  await settle();
  assert.equal(heard.length, 0);
  mock.timers.tick(1_000);
  assert.deepEqual(await reading, { ok: 1 });
  assert.equal(sent.length, 2);
  assert.deepEqual(heard, [{ method: "GET", path: "/learning/summary", body: { ok: 1 } }]);
});

test("답이 없어 다시 보낸 조회도 한 번만 들리고, 두 번째는 30초를 기다린다", async () => {
  answers = ["답 없음", "답 없음"];
  const reading = request("/daily");
  const failed = assert.rejects(reading, { code: "TIMEOUT" });
  await settle();
  mock.timers.tick(DEFAULT_TIMEOUT_MS);
  await settle();
  assert.equal(sent.length, 2);
  mock.timers.tick(29_999);
  await settle();
  assert.equal(heard.length, 0);
  mock.timers.tick(1);
  await failed;
  assert.equal(sent.length, 2);
  assert.equal(heard.length, 0);
});

test("제한 시간을 직접 정한 조회와 쓰기는 다시 보내지 않는다", async () => {
  answers = ["끊김"];
  await assert.rejects(request("/insights/summary", { timeoutMs: 8_000 }), { code: "NETWORK" });
  assert.equal(sent.length, 1);
  answers = ["끊김"];
  await assert.rejects(request("/daily/answers", { method: "POST", body: "{}" }), { code: "NETWORK" });
  assert.equal(sent.length, 2);
  assert.equal(heard.length, 0);
});

test("서버가 거절한 응답은 다시 보내지도 들려주지도 않는다", async () => {
  answers = [json({ code: "NOT_FOUND", message: "없어요" }, 404)];
  await assert.rejects(request("/learning/concepts/none"), { status: 404 });
  assert.equal(sent.length, 1);
  assert.equal(heard.length, 0);
});

test("듣는 쪽에서 오류가 나도 요청은 그대로 끝난다", async () => {
  const off = onResponse(() => { throw new Error("듣는 쪽의 오류"); });
  answers = [json({ ok: 1 }), new Response(null, { status: 204 })];
  assert.deepEqual(await request("/daily"), { ok: 1 });
  assert.equal(await request("/auth/logout", { method: "post" }), undefined);
  off();
  assert.deepEqual(heard.map(item => `${item.method} ${item.path}`), ["GET /daily", "POST /auth/logout"]);
});
