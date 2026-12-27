import assert from "node:assert/strict";
import { test } from "node:test";
import type { NotebookItem } from "../api/notebook";
import { appendItems, notesMarkdown, readNotebookQuery } from "./notebook.ts";

const item = (key: string, body: string | null, more: Partial<NotebookItem> = {}): NotebookItem => ({
  type: "TERM", key, title: key.toUpperCase(), summary: null, gone: false, saved: true,
  note: body === null ? null : { body, version: "v", updatedAt: "2026-12-25T00:00:00Z" }, addedAt: "2026-12-25T00:00:00Z", ...more,
});

test("주소에서 조건을 읽고 모르는 값은 전체로 본다", () => {
  assert.deepEqual(readNotebookQuery(new URLSearchParams("tab=notes&type=TERM&has=note&q= 금리 &sort=ADDED")), { type: "TERM", has: "NOTE", q: "금리", sort: "ADDED" });
  assert.deepEqual(readNotebookQuery(new URLSearchParams(`type=X&has=y&sort=z&q=${"가".repeat(80)}`)), { type: "ALL", has: "ALL", q: "가".repeat(50), sort: "UPDATED" });
});

test("이어 받은 쪽에서 이미 보이는 것은 뺀다", () => {
  const joined = appendItems([item("a", null), item("b", null)], [item("b", "고침"), item("c", null), item("a", null, { type: "CONCEPT" })]);
  assert.deepEqual(joined.map(row => `${row.type}/${row.key}`), ["TERM/a", "TERM/b", "TERM/c", "CONCEPT/a"]);
});

test("메모를 종류마다 묶어 글 파일로 만든다", () => {
  const text = notesMarkdown([
    item("per", "첫 줄\n둘째 줄\n\n새 문단"), item("roe", null),
    item("q1", "외울 것", { type: "CERT_QUESTION", title: "다음 중\n맞는 것은?", gone: true }),
    item("rate", "개념 메모", { type: "CONCEPT", title: "금리" }),
  ], "https://example.com", "2026-12-25");
  assert.equal(text, [
    "# 내 메모", "", "2026-12-25에 내려받았어요. 메모 3개예요.",
    "", "## 개념", "", "### 금리", "", "<https://example.com/learn/rate>", "", "개념 메모",
    "", "## 용어", "", "### PER", "", "<https://example.com/glossary/per>", "", "첫 줄  ", "둘째 줄", "", "새 문단",
    "", "## 투운사 문제", "", "### 다음 중 맞는 것은?", "", "원래 글이 없어졌어요.", "", "외울 것", "",
  ].join("\n"));
});
