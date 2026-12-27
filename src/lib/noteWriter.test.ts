import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTE_DRAFTS_KEY, draftPlace, parseDrafts, type DraftPlace, type NoteDraft } from "./noteDraft.ts";
import { NoteWriter, joinNotes, type Note } from "./noteWriter.ts";

const note = (body: string, version: string): Note => ({ body, version, updatedAt: "2027-01-01T00:00:00Z" });

/** 서버처럼 version을 견주는 가짜 */
function setup(start: Note | null = null, left: NoteDraft | null = null) {
  const world = { server: start, draft: left, online: true, saves: 0, timers: [] as (() => void)[] };
  const draft: DraftPlace = { read: () => world.draft, write: next => { world.draft = next; return true; } };
  const writer = new NoteWriter({
    load: async () => { if (!world.online) throw new Error(); return world.server; },
    save: async (body, version) => {
      if (!world.online) throw new Error();
      world.saves += 1;
      if (body === (world.server?.body ?? "")) return world.server;
      if (version !== (world.server?.version ?? null)) return "conflict";
      world.server = body.trim() ? note(body, `v${world.saves}`) : null;
      return world.server;
    },
  }, draft, { set: run => { world.timers = [run]; return 1; }, clear: () => { world.timers = []; } });
  const tick = async () => { for (const run of world.timers.splice(0)) run(); await writer.save(); };
  return { world, writer, tick };
}

test("멈춘 뒤에 한 번 저장하고 남겨 둔 글을 지운다", async () => {
  const { world, writer, tick } = setup();
  await writer.open();
  writer.write("금");
  writer.write("금리");
  assert.equal(writer.current().status, "typing");
  assert.equal(world.saves, 0);
  assert.deepEqual(world.draft, { body: "금리", base: null });
  await tick();
  assert.equal(world.server?.body, "금리");
  assert.equal(world.saves, 1);
  assert.equal(writer.current().status, "saved");
  assert.equal(world.draft, null);
});

test("저장하는 사이에 더 쓴 글도 이어서 저장한다", async () => {
  const { world, writer, tick } = setup();
  await writer.open();
  writer.write("하나");
  const first = writer.save();
  writer.write("하나 둘");
  await first;
  assert.equal(writer.current().status, "typing");
  await tick();
  assert.equal(world.server?.body, "하나 둘");
});

test("저장하지 못하면 글을 이 기기에 남기고, 다시 저장하면 끝난다", async () => {
  const { world, writer } = setup(note("처음", "a"));
  await writer.open();
  world.online = false;
  writer.write("고친 글");
  await writer.save();
  assert.equal(writer.current().status, "failed");
  assert.equal(writer.current().kept, true);
  assert.deepEqual(world.draft, { body: "고친 글", base: "a" });
  world.online = true;
  await writer.save();
  assert.equal(writer.current().status, "saved");
  assert.equal(world.server?.body, "고친 글");
});

test("남겨 둔 글은 다시 열 때 이어서 저장한다", async () => {
  const { world, writer } = setup(note("처음", "a"), { body: "이어 쓴 글", base: "a" });
  await writer.open();
  assert.equal(world.server?.body, "이어 쓴 글");
  assert.equal(world.draft, null);
});

test("다른 기기에서 고친 것과 부딪치면 덮어쓰지 않고 둘 다 준다", async () => {
  const { world, writer, tick } = setup(note("처음", "a"));
  await writer.open();
  world.server = note("휴대폰에서 고침", "b");
  writer.write("컴퓨터에서 고침");
  await tick();
  assert.equal(world.server?.body, "휴대폰에서 고침");
  assert.deepEqual(writer.current(), { status: "conflict", body: "컴퓨터에서 고침", other: "휴대폰에서 고침", kept: true });
  await tick();
  assert.equal(world.server?.body, "휴대폰에서 고침");
  await writer.settle(joinNotes("휴대폰에서 고침", "컴퓨터에서 고침"));
  assert.equal(world.server?.body, "휴대폰에서 고침\n\n컴퓨터에서 고침");
  assert.equal(writer.current().status, "saved");
});

test("부딪친 채로 닫았다 열어도 다시 둘 다 보여 준다", async () => {
  const { world, writer, tick } = setup(note("처음", "a"));
  await writer.open();
  world.server = note("다른 글", "b");
  writer.write("내 글");
  await tick();
  writer.write("내 글 더");
  const again = setup(world.server, world.draft);
  await again.writer.open();
  assert.equal(again.writer.current().status, "conflict");
  assert.equal(again.world.server?.body, "다른 글");
  await again.writer.settle("다른 글");
  assert.equal(again.world.draft, null);
  assert.equal(again.writer.current().status, "saved");
});

test("다른 기기에서 지운 메모도 부딪친 것으로 본다", async () => {
  const { world, writer, tick } = setup(note("처음", "a"));
  await writer.open();
  world.server = null;
  writer.write("고친 글");
  await tick();
  assert.equal(writer.current().status, "conflict");
  assert.equal(writer.current().other, "");
  await writer.settle("고친 글");
  assert.equal(world.server?.body, "고친 글");
});

test("다 지우거나 빈칸만 남기면 메모가 지워진다", async () => {
  const { world, writer, tick } = setup(note("처음", "a"));
  await writer.open();
  writer.write("  ");
  await tick();
  assert.equal(world.server, null);
  assert.equal(writer.current().status, "saved");
});

test("읽지 못했으면 쓰지 못하게 하고, 다시 읽으면 열린다", async () => {
  const { world, writer } = setup(note("처음", "a"));
  world.online = false;
  await writer.open();
  writer.write("덮어쓰면 안 됨");
  assert.deepEqual([writer.current().status, writer.current().body], ["unread", ""]);
  world.online = true;
  await writer.open();
  assert.equal(writer.current().body, "처음");
});

test("남겨 둔 글은 회원과 자리마다 따로 있다", () => {
  const map = new Map<string, string>();
  const store = { getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); }, removeItem: (key: string) => { map.delete(key); } };
  const [one, two] = ["u1/TERM/per", "u2/TERM/per"].map(id => draftPlace(() => store, id));
  one.write({ body: "하나", base: null });
  two.write({ body: "둘", base: "v" });
  assert.deepEqual([one.read(), two.read()], [{ body: "하나", base: null }, { body: "둘", base: "v" }]);
  one.write(null);
  two.write(null);
  assert.equal(map.has(NOTE_DRAFTS_KEY), false);
  assert.deepEqual(parseDrafts("[1,{}]"), []);
});
