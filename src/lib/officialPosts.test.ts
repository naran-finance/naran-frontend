import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { OfficialPost } from "../api/communityOfficial.ts";
import { draftOf, movedPin, pinnedIds, sameDraft, withOfficial } from "./officialPosts.ts";

const post = (id: string, day: number, pinned = false): OfficialPost => ({
  id, category: "FREE", title: id, body: "내용", authorName: "운영팀", pinned, hidden: false,
  createdAt: `2026-12-${String(day).padStart(2, "0")}T00:00:00Z`, editedAt: null,
});

describe("고정 순서", () => {
  it("한 칸씩 옮기고 받은 배열은 바꾸지 않는다", () => {
    const ids = ["a", "b", "c"];
    assert.deepEqual(movedPin(ids, "c", -1), ["a", "c", "b"]);
    assert.deepEqual(movedPin(ids, "a", 1), ["b", "a", "c"]);
    assert.deepEqual(ids, ["a", "b", "c"]);
  });

  it("끝에 있거나 고정하지 않은 글은 옮기지 않는다", () => {
    assert.deepEqual(movedPin(["a", "b"], "a", -1), ["a", "b"]);
    assert.deepEqual(movedPin(["a", "b"], "b", 1), ["a", "b"]);
    assert.deepEqual(movedPin(["a", "b"], "z", 1), ["a", "b"]);
  });
});

describe("글 하나를 목록에 넣기", () => {
  const items = [post("old-pin", 1, true), post("new-pin", 9, true), post("late", 8), post("early", 2)];

  it("새 글은 고정한 글 아래에 최신순으로 들어간다", () => {
    assert.deepEqual(withOfficial(items, post("mid", 5)).map(item => item.id), ["old-pin", "new-pin", "late", "mid", "early"]);
  });

  it("고정이 풀린 글은 아래로 내려가고 고정 순서는 남는다", () => {
    const next = withOfficial(items, { ...items[0], pinned: false, hidden: true });
    assert.deepEqual(next.map(item => item.id), ["new-pin", "late", "early", "old-pin"]);
    assert.deepEqual(pinnedIds(next), ["new-pin"]);
  });
});

it("분류, 제목, 내용이 모두 같을 때만 같은 글로 본다", () => {
  const draft = draftOf(post("a", 1));
  assert.equal(sameDraft(draft, { ...draft }), true);
  assert.equal(sameDraft(draft, { ...draft, body: "다른 내용" }), false);
  assert.equal(sameDraft(draft, { ...draft, category: "STUDY" }), false);
});
