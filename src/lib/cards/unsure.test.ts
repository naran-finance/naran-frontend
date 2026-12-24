import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_UNSURE, applyAnswer, dueUnsure, parseUnsure } from "./unsure.ts";

const TODAY = "2026-12-25";

test("망가진 값은 버리고 같은 용어는 한 번만 읽는다", () => {
  assert.deepEqual(parseUnsure(null), []);
  assert.deepEqual(parseUnsure("{깨진"), []);
  assert.deepEqual(parseUnsure('{"slug":"per"}'), []);
  assert.deepEqual(parseUnsure('[{"slug":"per","day":"2026-12-24"},{"slug":"per","day":"2026-12-20"},null,{"slug":3},{"slug":"etf"}]'),
    [{ slug: "per", day: "2026-12-24" }, { slug: "etf", day: "" }]);
});

test("헷갈린 말은 오늘 날짜로 맨 앞에 한 번만 남는다", () => {
  const list = applyAnswer([{ slug: "etf", day: "2026-12-20" }, { slug: "per", day: "2026-12-21" }], "per", false, TODAY);
  assert.deepEqual(list, [{ slug: "per", day: TODAY }, { slug: "etf", day: "2026-12-20" }]);
});

test("안다고 고르면 전날까지 헷갈렸던 것만 빠진다", () => {
  const list = [{ slug: "per", day: TODAY }, { slug: "etf", day: "2026-12-24" }];
  assert.deepEqual(applyAnswer(list, "per", true, TODAY), list);
  assert.deepEqual(applyAnswer(list, "etf", true, TODAY), [list[0]]);
});

test("다음 날부터 다시 나오고 오래된 것이 앞에 온다", () => {
  const list = [{ slug: "a", day: TODAY }, { slug: "b", day: "2026-12-24" }, { slug: "c", day: "2026-12-20" }];
  assert.deepEqual(dueUnsure(list, TODAY), ["c", "b"]);
  assert.deepEqual(dueUnsure(list, "2026-12-26"), ["c", "b", "a"]);
});

test("서버가 받는 수보다 많이 남기지 않는다", () => {
  let list = parseUnsure("[]");
  for (let index = 0; index < MAX_UNSURE + 5; index += 1) list = applyAnswer(list, `t${index}`, false, TODAY);
  assert.equal(list.length, MAX_UNSURE);
  assert.equal(list[0].slug, `t${MAX_UNSURE + 4}`);
});
