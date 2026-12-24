import assert from "node:assert/strict";
import { test } from "node:test";
import { BookmarkBook, GUEST_BOOKMARKS_KEY, MAX_GUEST_BOOKMARKS, guestPlace, parseGuestBookmarks, type Bookmark } from "./bookmarks.ts";
import { STUDY_TYPES, isStudyType, studyHref } from "./studyItem.ts";

const term = (key: string): Bookmark => ({ type: "TERM", key });
const keys = (book: BookmarkBook) => book.current().items?.map(item => item.key);

/** 요청마다 직접 끝내거나 실패시킬 수 있는 서버 */
function server(items: Bookmark[] = []) {
  const sent: { key: string; on: boolean; done: () => void; fail: () => void }[] = [];
  return {
    sent,
    place: {
      load: async () => items,
      save: (item: Bookmark, on: boolean) => new Promise<void>((done, fail) => sent.push({ key: item.key, on, done, fail: () => fail(new Error("끊겼어요")) })),
    },
  };
}
const settle = () => new Promise(resolve => setTimeout(resolve));

function storage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value); },
    removeItem: (key: string) => { map.delete(key); },
  };
}

test("누른 순간 담긴 것으로 보이고 저장이 끝나도 그대로다", async () => {
  const { sent, place } = server([term("per")]);
  const book = new BookmarkBook(place);
  await book.load();
  const done = book.set(term("roe"), true);
  assert.deepEqual(keys(book), ["roe", "per"]);
  sent[0].done();
  await done;
  assert.deepEqual(keys(book), ["roe", "per"]);
});

test("저장하지 못하면 되돌리고 까닭을 알린다", async () => {
  const { sent, place } = server([term("per"), term("roe")]);
  const book = new BookmarkBook(place);
  await book.load();
  const done = book.set(term("roe"), false);
  assert.deepEqual(keys(book), ["per"]);
  sent[0].fail();
  await assert.rejects(done, /끊겼어요/);
  assert.deepEqual(keys(book), ["per", "roe"]);
});

test("빠르게 여러 번 눌러도 하나씩 보내고 마지막에 누른 대로 끝난다", async () => {
  const { sent, place } = server();
  const book = new BookmarkBook(place);
  await book.load();
  const first = book.set(term("per"), true);
  void book.set(term("per"), false);
  assert.equal(sent.length, 1);
  assert.deepEqual(keys(book), []);
  sent[0].done();
  await settle();
  assert.deepEqual(sent.map(item => item.on), [true, false]);
  sent[1].done();
  await first;
  assert.deepEqual(keys(book), []);
});

test("한 개가 실패해도 함께 담던 다른 것은 남는다", async () => {
  const { sent, place } = server();
  const book = new BookmarkBook(place);
  await book.load();
  const bad = book.set(term("per"), true);
  const good = book.set(term("roe"), true);
  sent[0].fail();
  sent[1].done();
  await assert.rejects(bad);
  await good;
  assert.deepEqual(keys(book), ["roe"]);
});

test("목록을 읽지 못했으면 다시 읽어 보고, 그래도 안 되면 담지 않는다", async () => {
  const book = new BookmarkBook({ load: () => Promise.reject(new Error()), save: async () => assert.fail("보내면 안 된다") });
  await book.load();
  assert.deepEqual(book.current(), { items: null, failed: true });
  await assert.rejects(book.set(term("per"), true), /불러오지 못했어요/);
});

test("비회원은 이 브라우저에 담고 한도를 넘으면 담지 않는다", async () => {
  const store = storage();
  const book = new BookmarkBook(guestPlace(() => store));
  await book.load();
  for (let index = 0; index < MAX_GUEST_BOOKMARKS; index += 1) await book.set({ ...term(`t${index}`), label: `용어 ${index}` }, true);
  await assert.rejects(book.set(term("more"), true), /20개까지/);
  assert.equal(book.current().items?.length, MAX_GUEST_BOOKMARKS);
  const saved = parseGuestBookmarks(store.map.get(GUEST_BOOKMARKS_KEY) ?? null);
  assert.deepEqual(saved[0], { type: "TERM", key: "t19", label: "용어 19" });
  for (const item of saved) await book.set(item, false);
  assert.equal(store.map.size, 0);
});

test("저장소의 값이 망가졌거나 모르는 종류면 버린다", () => {
  assert.deepEqual(parseGuestBookmarks("{"), []);
  assert.deepEqual(parseGuestBookmarks(JSON.stringify([null, { type: "X", key: "a" }, { type: "TERM", key: "" }, term("per"), term("per")])), [{ ...term("per"), label: undefined }]);
});

test("종류마다 원래 화면의 주소가 있다", () => {
  assert.deepEqual(STUDY_TYPES.map(type => studyHref({ type, key: "a b" })), [
    "/learn/a%20b", "/glossary/a%20b", "/academy/cert-lab/questions/a%20b", "/academy/cert-lab/notes/a%20b", "/market/a%20b", "/community/a%20b",
  ]);
  assert.equal(isStudyType("toString"), false);
});
