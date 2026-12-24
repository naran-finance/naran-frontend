import { test } from "node:test";
import assert from "node:assert/strict";
import type { Announcement } from "../api/announcements.ts";
import {
  BODY_MAX, LINK_MAX, NEW_FORM, TITLE_MAX, announcementState, bannerId, checkForm, fromKstInput, linkAllowed, standing, toDraft, toForm, toKstInput,
} from "./announcementForm.ts";

const at = (instant: string) => Date.parse(instant);

function notice(change: Partial<Announcement> = {}): Announcement {
  return { id: 1, title: "점검 안내", body: "", level: "INFO", linkTo: null, startsAt: null, endsAt: null, pinned: true, createdAt: "2026-12-20T00:00:00Z", ...change };
}

test("서버 시각을 한국 시간 입력 글자로 바꾼다", () => {
  assert.equal(toKstInput("2026-12-27T04:23:07Z"), "2026-12-27T13:23");
  assert.equal(toKstInput("2026-12-31T15:30:00.123456Z"), "2027-01-01T00:30");
  assert.equal(toKstInput(null), "");
  assert.equal(toKstInput("언젠가"), "");
});

test("한국 시간 입력 글자를 서버에 보낼 시각으로 바꾼다", () => {
  assert.equal(fromKstInput("2026-12-27T13:23"), "2026-12-27T04:23:00Z");
  assert.equal(fromKstInput("2027-01-01T00:30"), "2026-12-31T15:30:00Z");
  assert.equal(fromKstInput("2026-12-27T13:23:45"), "2026-12-27T04:23:45Z");
  assert.equal(fromKstInput(""), null);
  assert.equal(fromKstInput("내일"), null);
});

test("입력 글자와 서버 시각은 서로 오가도 분까지 같다", () => {
  for (const instant of ["2026-12-24T00:00:00Z", "2026-12-24T14:59:00Z", "2026-12-24T15:00:00Z", "2027-02-28T23:59:00Z"]) {
    assert.equal(fromKstInput(toKstInput(instant)), instant);
  }
});

test("보낼 때 제목은 한 줄로 다듬고 빈 칸은 null로 보낸다", () => {
  const draft = toDraft({ ...NEW_FORM, title: "  설 연휴\n답변 안내  ", body: "  첫 줄\n둘째 줄  ", linkTo: "   ", startsAt: "", endsAt: "2026-12-30T09:00" });
  assert.deepEqual(draft, {
    title: "설 연휴 답변 안내", body: "첫 줄\n둘째 줄", level: "INFO", linkTo: null, startsAt: null, endsAt: "2026-12-30T00:00:00Z", pinned: true,
  });
});

test("받은 공지를 양식으로 옮겼다가 다시 보내도 내용이 같다", () => {
  const item = notice({ body: "내용", level: "URGENT", linkTo: "/support?tab=notice", startsAt: "2026-12-25T00:00:00Z", endsAt: "2026-12-26T00:00:00Z", pinned: false });
  assert.deepEqual(toDraft(toForm(item)), {
    title: item.title, body: item.body, level: item.level, linkTo: item.linkTo, startsAt: item.startsAt, endsAt: item.endsAt, pinned: item.pinned,
  });
});

test("서비스 안의 주소만 받는다", () => {
  for (const link of ["/today", "/support?tab=notice", "/glossary/per#top", "/a/b-c_d", "/검색?q=//x"]) assert.equal(linkAllowed(link), true, link);
  for (const link of [
    "today", "https://example.com", "//example.com", "/\\example.com", "/a b", "/a\tb", "/a\u00a0b", "/a\u0000b",
    "/a//b", "/./a", "/a/..", "/a/../b", `/${"a".repeat(LINK_MAX)}`,
  ]) {
    assert.equal(linkAllowed(link), false, link);
  }
});

test("저장하기 전에 고칠 곳을 알린다", () => {
  assert.deepEqual(checkForm({ ...NEW_FORM, title: "안내" }), {});
  assert.ok(checkForm(NEW_FORM).title);
  assert.ok(checkForm({ ...NEW_FORM, title: "   \n " }).title);
  assert.ok(checkForm({ ...NEW_FORM, title: "가".repeat(TITLE_MAX + 1) }).title);
  assert.equal(checkForm({ ...NEW_FORM, title: "가".repeat(TITLE_MAX) }).title, undefined);
  assert.ok(checkForm({ ...NEW_FORM, title: "안내", body: "가".repeat(BODY_MAX + 1) }).body);
  assert.ok(checkForm({ ...NEW_FORM, title: "안내", linkTo: "https://example.com" }).linkTo);
  assert.equal(checkForm({ ...NEW_FORM, title: "안내", linkTo: " /today " }).linkTo, undefined);
});

test("끝나는 때는 시작하는 때보다 뒤여야 한다", () => {
  const base = { ...NEW_FORM, title: "안내", startsAt: "2026-12-27T13:00" };
  assert.ok(checkForm({ ...base, endsAt: "2026-12-27T13:00" }).endsAt);
  assert.ok(checkForm({ ...base, endsAt: "2026-12-27T12:59" }).endsAt);
  assert.equal(checkForm({ ...base, endsAt: "2026-12-27T13:01" }).endsAt, undefined);
  assert.equal(checkForm({ ...base, endsAt: "" }).endsAt, undefined);
});

test("시작하는 바로 그때부터 보이고 끝나는 바로 그때부터 보이지 않는다", () => {
  const item = { startsAt: "2026-12-25T00:00:00Z", endsAt: "2026-12-26T00:00:00Z" };
  assert.equal(announcementState(item, at("2026-12-24T23:59:59Z")), "SCHEDULED");
  assert.equal(announcementState(item, at("2026-12-25T00:00:00Z")), "LIVE");
  assert.equal(announcementState(item, at("2026-12-25T23:59:59Z")), "LIVE");
  assert.equal(announcementState(item, at("2026-12-26T00:00:00Z")), "ENDED");
  assert.equal(announcementState({ startsAt: null, endsAt: null }, at("2026-12-24T00:00:00Z")), "LIVE");
});

test("띠에는 보이는 고정 공지 가운데 가장 늦게 보이기 시작한 것이 올라간다", () => {
  const now = at("2026-12-24T12:00:00Z");
  const items = [
    notice({ id: 1, createdAt: "2026-12-20T00:00:00Z" }),
    notice({ id: 2, createdAt: "2026-12-10T00:00:00Z", startsAt: "2026-12-23T00:00:00Z" }),
    notice({ id: 3, createdAt: "2026-12-24T00:00:00Z", pinned: false }),
    notice({ id: 4, createdAt: "2026-12-24T01:00:00Z", startsAt: "2026-12-25T00:00:00Z" }),
    notice({ id: 5, createdAt: "2026-12-24T02:00:00Z", endsAt: "2026-12-24T03:00:00Z" }),
  ];
  assert.equal(bannerId(items, now), 2);
  assert.equal(bannerId(items, at("2026-12-25T00:00:00Z")), 4);
  assert.equal(bannerId(items.filter(item => !item.pinned), now), null);
  assert.equal(bannerId([], now), null);
});

test("공지마다 지금 방문자에게 어떻게 보이는지 가른다", () => {
  const now = at("2026-12-24T12:00:00Z");
  const items = [
    notice({ id: 1, createdAt: "2026-12-20T00:00:00Z" }),
    notice({ id: 2, createdAt: "2026-12-23T00:00:00Z" }),
    notice({ id: 3, createdAt: "2026-12-24T00:00:00Z", pinned: false }),
    notice({ id: 4, startsAt: "2026-12-25T00:00:00Z" }),
    notice({ id: 5, endsAt: "2026-12-24T03:00:00Z" }),
  ];
  const onBand = bannerId(items, now);
  assert.deepEqual(items.map(item => standing(item, now, onBand)), ["BEHIND", "ON_BAND", "OFF_BAND", "SCHEDULED", "ENDED"]);
});

test("보이기 시작한 때가 같으면 번호가 큰 공지가 띠에 올라간다", () => {
  const same = "2026-12-20T00:00:00Z";
  assert.equal(bannerId([notice({ id: 7, createdAt: same }), notice({ id: 9, createdAt: same })], at("2026-12-24T00:00:00Z")), 9);
});

test("방문자 목록의 스무 건 밖에 있는 고정 공지는 띠에 올라가지 않는다", () => {
  const newer = Array.from({ length: 20 }, (_, index) => notice({ id: 100 + index, pinned: false, createdAt: `2026-12-22T00:00:${String(index).padStart(2, "0")}Z` }));
  assert.equal(bannerId([notice({ id: 1, createdAt: "2026-12-01T00:00:00Z" }), ...newer], at("2026-12-24T00:00:00Z")), null);
});
