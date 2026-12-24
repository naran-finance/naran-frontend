import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { DEVICE_KEYS, PERSONAL_KEYS, isPersonal, removePersonal } from "./personalRecords.ts";

const SRC = join(import.meta.dirname, "..");

function store(keys: string[]) {
  const left = [...keys];
  return {
    left,
    get length() { return left.length; },
    key: (index: number) => left[index] ?? null,
    removeItem: (key: string) => { left.splice(left.indexOf(key), 1); },
  };
}

test("사람의 기록만 지우고 기기 설정은 남긴다", () => {
  const mixed = store([
    "finmate.theme", "finmate.user", "finmate.watch", "finmate.compare", "finmate.recent", "naran.predict.stats.v1",
    "naran.academy.membership.v1", "naran.academy.other", "naran.announcements.closed.v1", "naran.cert.am.practice.v1", "other.site",
  ]);
  removePersonal(mixed);
  assert.deepEqual(mixed.left, ["finmate.theme", "naran.announcements.closed.v1", "other.site"]);
});

test("앞머리로 적은 키는 이름이 비슷한 다른 키를 고르지 않는다", () => {
  assert.equal(isPersonal("naran.academy.old"), true);
  assert.equal(isPersonal("naran.academyx"), false);
  assert.equal(isPersonal("x.naran.academy.y"), false);
  assert.equal(isPersonal("finmate.watchers"), false);
});

test("한 키가 두 쪽에 함께 있지 않다", () => {
  assert.deepEqual(DEVICE_KEYS.filter(isPersonal), []);
});

test("소스에 적힌 저장소 키는 모두 사람의 기록이나 기기 설정 가운데 하나다", () => {
  const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter(file => /\.tsx?$/.test(file) && !/\.test\.ts$/.test(file) && !file.endsWith("personalRecords.ts"));
  const found = new Set(files.flatMap(file => [...readFileSync(join(SRC, file), "utf8").matchAll(/["'`]((?:naran|finmate)\.[\w.]+)["'`]/g)].map(match => match[1])));
  assert.ok(found.size >= 15, `찾은 키가 너무 적다: ${[...found].join(", ")}`);
  assert.deepEqual([...found].filter(key => !isPersonal(key) && !DEVICE_KEYS.includes(key)), []);
  // 목록에만 있고 쓰지 않는 키도 남기지 않는다.
  assert.deepEqual([...PERSONAL_KEYS, ...DEVICE_KEYS].filter(key => ![...found].some(used => (key.endsWith(".") ? used.startsWith(key) : used === key))), []);
});
