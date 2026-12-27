import assert from "node:assert/strict";
import { test } from "node:test";
import { ANNOUNCEMENT_LEVELS, addClosed, insideLink, parseClosed, pickBanner, showsNow } from "./announcements.ts";

const item = (id: number, pinned: boolean) => ({ id, pinned, title: `공지 ${id}` });

test("맨 위 띠에는 목록에서 처음 나오는 고정 공지를 올린다", () => {
  assert.deepEqual(pickBanner([item(9, false), item(7, true), item(5, true)], []), item(7, true));
  assert.equal(pickBanner([item(9, false), item(8, false)], []), null);
  assert.equal(pickBanner([], []), null);
});

test("닫은 공지는 다시 올리지 않고 더 오래된 공지로 넘어가지도 않는다", () => {
  assert.equal(pickBanner([item(7, true), item(5, true)], [7]), null);
  assert.deepEqual(pickBanner([item(7, true), item(5, true)], [5]), item(7, true));
});

test("목록이 이상하게 와도 깨지지 않는다", () => {
  assert.equal(pickBanner(null, []), null);
  assert.equal(pickBanner(undefined, []), null);
  assert.equal(pickBanner({ items: [] } as never, []), null);
  assert.equal(pickBanner([null, { id: "7", pinned: true }, { id: 3, pinned: "yes" }] as never, []), null);
});

test("닫은 공지 번호를 더하고 읽는다", () => {
  let saved: string | null = null;
  saved = addClosed(saved, 3);
  saved = addClosed(saved, 5);
  saved = addClosed(saved, 3);
  assert.deepEqual(parseClosed(saved), [5, 3]);
  assert.deepEqual(parseClosed(null), []);
  assert.deepEqual(parseClosed("not json"), []);
  assert.deepEqual(parseClosed('{"a":1}'), []);
  assert.deepEqual(parseClosed('[1,"2",null,3.5,4]'), [1, 4]);
});

test("닫은 공지 번호는 최근 서른 개만 남긴다", () => {
  let saved: string | null = null;
  for (let id = 1; id <= 45; id += 1) saved = addClosed(saved, id);
  const kept = parseClosed(saved);
  assert.equal(kept.length, 30);
  assert.equal(kept[0], 16);
  assert.equal(kept.at(-1), 45);
});

test("공지의 주소는 서비스 안의 것만 쓴다", () => {
  assert.equal(insideLink("/today"), "/today");
  assert.equal(insideLink("/support?tab=notice#top"), "/support?tab=notice#top");
  assert.equal(insideLink("//evil.example/x"), null);
  assert.equal(insideLink("https://evil.example"), null);
  assert.equal(insideLink("javascript:alert(1)"), null);
  assert.equal(insideLink("/a\\b"), null);
  assert.equal(insideLink("/a b"), null);
  assert.equal(insideLink(""), null);
  assert.equal(insideLink(null), null);
});

test("화면을 연 직후에 왔거나 급한 공지만 바로 올린다", () => {
  assert.equal(showsNow("INFO", 300, 1200), true);
  assert.equal(showsNow("NOTICE", 1200, 1200), true);
  assert.equal(showsNow("NOTICE", 1201, 1200), false);
  assert.equal(showsNow("INFO", 15000, 1200), false);
  assert.equal(showsNow("URGENT", 15000, 1200), true);
});

test("종류마다 이름이 있다", () => {
  assert.deepEqual(Object.keys(ANNOUNCEMENT_LEVELS), ["INFO", "NOTICE", "URGENT"]);
  for (const level of Object.values(ANNOUNCEMENT_LEVELS)) assert.ok(level.label.length > 0);
});
