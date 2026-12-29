import { test } from "node:test";
import assert from "node:assert/strict";
import { BATCH, pageKeys, planBatches } from "./cloudfrontPages.ts";

test("만든 화면의 주소만 뽑고 앱의 틀과 다른 파일은 뺀다", () => {
  const files = ["index.html", "glossary\\per\\index.html", "glossary/index.html", "tradingview-chart.html", "assets/index-a.js", "sitemap.xml"];
  assert.deepEqual(pageKeys(files), ["/glossary", "/glossary/per"]);
});

test("한글이 든 주소는 브라우저가 보내는 꼴로 적는다", () => {
  assert.deepEqual(pageKeys(["glossary/주가/index.html"]), ["/glossary/%EC%A3%BC%EA%B0%80"]);
});

test("새 주소는 넣고 없어진 주소는 뺀다", () => {
  assert.deepEqual(planBatches(["/a", "/b"], ["/b", "/old"]), [{ Puts: [{ Key: "/a", Value: "1" }], Deletes: [{ Key: "/old" }] }]);
  assert.deepEqual(planBatches(["/a"], ["/a"]), []);
});

test("한 번에 바꿀 수 있는 수로 나누고 빠뜨리지 않는다", () => {
  const wanted = Array.from({ length: BATCH * 2 + 3 }, (_, index) => `/p${index}`);
  const batches = planBatches(wanted, ["/old"]);
  assert.equal(batches.length, 3);
  for (const batch of batches) assert.ok(batch.Puts.length + batch.Deletes.length <= BATCH);
  assert.deepEqual(batches.flatMap(batch => batch.Puts.map(put => put.Key)), wanted);
  assert.deepEqual(batches.flatMap(batch => batch.Deletes), [{ Key: "/old" }]);
});
