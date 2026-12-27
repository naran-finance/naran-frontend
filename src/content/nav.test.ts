import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ACCOUNT, SECTIONS, SERVICE, locate, pageLabel, pageMatches, shownPages, tabPages } from "./nav.ts";

const ALL = [...SECTIONS, ACCOUNT, SERVICE];
const PAGES = ALL.flatMap(section => section.pages);
const NO_FUNDS = { funds: false };
const app = readFileSync(join(import.meta.dirname, "../App.tsx"), "utf8");

test("메뉴의 모든 주소는 하나뿐이고 실제로 열리는 화면이다", () => {
  const paths = PAGES.map(page => page.to);
  assert.equal(new Set(paths).size, paths.length);
  for (const path of paths) assert.ok(app.includes(`path="${path}"`), path);
});

test("배우기의 탭은 다섯, 실험실의 탭은 여섯을 넘지 않는다", () => {
  const count = (id: string) => tabPages(SECTIONS.find(section => section.id === id)!, { funds: true }).length;
  assert.ok(count("learn") <= 5);
  assert.ok(count("lab") <= 6);
  for (const section of ALL) assert.ok(tabPages(section, { funds: true }).length <= 6, section.id);
});

test("안에서 들어가는 화면은 같은 구역의 탭에 매달리고 전체 메뉴에는 남는다", () => {
  for (const section of ALL) {
    for (const page of section.pages.filter(item => item.within)) {
      assert.ok(tabPages(section, NO_FUNDS).some(item => item.to === page.within), page.to);
      assert.ok(shownPages(section, NO_FUNDS).includes(page), page.to);
    }
  }
});

test("화면마다 이름만으로 모자란 사람을 위한 한 줄 설명이 있다", () => {
  for (const page of PAGES) {
    assert.ok(page.desc.length >= 6 && page.desc.length <= 28, `${page.label}: ${page.desc}`);
    assert.notEqual(page.desc, page.label);
  }
});

test("옮긴 화면도 주소로 찾으면 새 구역이 켜진다", () => {
  assert.equal(locate("/wealth")?.section.id, "tools");
  assert.equal(locate("/tools/loan-repayment")?.section.id, "tools");
  assert.equal(locate("/reader")?.section.id, "tools");
  assert.equal(locate("/me/bias-report")?.section.id, "lab");
  assert.equal(locate("/me")?.section.id, "account");
  assert.equal(locate("/academy/cert-lab/notes/x")?.section.id, "cert");
  assert.equal(locate("/roadmap")?.page.to, "/courses");
  assert.equal(pageLabel("/glossary/cards"), "단어 카드");
});

test("전체 메뉴에서는 이름에 없는 말로도 찾는다", () => {
  const find = (query: string) => PAGES.filter(page => pageMatches(page, query)).map(page => page.to);
  assert.ok(find("적금").includes("/tools"));
  assert.ok(find("뉴스").includes("/reader"));
  assert.ok(find("원 달러").includes("/market"));
  assert.ok(find("자격증").includes("/academy/cert-lab"));
  assert.deepEqual(find("없는말없는말"), []);
  assert.equal(find(" ").length, PAGES.length);
});
