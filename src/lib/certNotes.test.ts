import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chapterByQuestion, chapterPracticePath, chaptersToReview, formulaMatches, formulaPath, notePath, parseRead, questionPath, searchHits, splitKeys, weakFirst, withoutKeys,
} from "./certNotes.ts";

test("가리는 말을 나누고, 짝이 없는 표시는 글자로 둔다", () => {
  assert.deepEqual(splitKeys("공제는 한 해 [[250만 원]]이에요."), [
    { text: "공제는 한 해 ", key: false }, { text: "250만 원", key: true }, { text: "이에요.", key: false },
  ]);
  assert.deepEqual(splitKeys("[[가]][[나]]"), [{ text: "가", key: true }, { text: "나", key: true }]);
  assert.deepEqual(splitKeys("열기만 [[ 했어요"), [{ text: "열기만 [[ 했어요", key: false }]);
  assert.deepEqual(splitKeys(""), []);
  assert.equal(withoutKeys("원칙 [[5년]], 신고하지 않았으면 [[7년]]"), "원칙 5년, 신고하지 않았으면 7년");
});

test("주소", () => {
  assert.equal(notePath("bond"), "/academy/cert-lab/notes/bond");
  assert.equal(questionPath("am-s2-03"), "/academy/cert-lab/questions/am-s2-03");
  assert.equal(formulaPath("capm"), "/academy/cert-lab/formulas#formula-capm");
  assert.equal(chapterPracticePath("bond"), "/academy/cert-lab?tab=practice&chapter=bond");
});

const chapter = (slug: string, ...questionIds: string[]) => ({ slug, name: slug, questionIds });
const SUBJECTS = [{ chapters: [chapter("tax", "q1", "q2"), chapter("fund", "q3")] }, { chapters: [chapter("bond", "q4", "q5")] }];

test("틀린 문항이 많은 단원부터 고르고, 같은 문항은 한 번만 센다", () => {
  const found = chaptersToReview(["q3", "q4", "q5", "q4", "모르는 문항"], chapterByQuestion(SUBJECTS));
  assert.deepEqual(found.map(item => [item.chapter.slug, item.wrong]), [["bond", 2], ["fund", 1]]);
  assert.deepEqual(chaptersToReview([], chapterByQuestion(SUBJECTS)), []);
});

test("약한 단원부터: 틀린 단원, 안 푼 단원, 다 맞힌 단원", () => {
  const chapters = ["perfect", "once", "half", "untouched"].map(slug => ({ slug }));
  const records = new Map([
    ["perfect", { solved: 5, wrong: 0 }], ["once", { solved: 1, wrong: 1 }], ["half", { solved: 20, wrong: 15 }], ["untouched", { solved: 0, wrong: 0 }],
  ]);
  assert.deepEqual(weakFirst(chapters, records).map(item => item.slug), ["half", "once", "untouched", "perfect"]);
  // 비회원은 틀린 수만 안다.
  const guest = new Map([["half", { solved: null, wrong: 1 }], ["untouched", { solved: null, wrong: 3 }]]);
  assert.deepEqual(weakFirst(chapters, guest).map(item => item.slug), ["untouched", "half", "perfect", "once"]);
  assert.deepEqual(weakFirst(chapters, new Map()), chapters);
});

test("전체 검색에는 같은 곳으로 가는 결과를 하나만 넣는다", () => {
  const hit = (formulaId: string | null, title: string | null, text: string) => ({ chapter: "bond", chapterName: "채권", title, text, formulaId });
  assert.deepEqual(searchHits([hit(null, null, "듀레이션은 [[길수록]]"), hit("duration", "듀레이션", "D = …"), hit(null, "표", "다른 줄")], 5), [
    { to: "/academy/cert-lab/notes/bond", title: "채권", note: "듀레이션은 길수록" },
    { to: "/academy/cert-lab/formulas#formula-duration", title: "듀레이션", note: "D = …" },
  ]);
});

test("공식 찾기는 띄어쓰기와 대소문자를 무시한다", () => {
  const capm = { name: "CAPM 기대수익률", expression: "E(R) = Rf + β × (Rm − Rf)", when: "위험에 맞는 수익률", symbols: [{ symbol: "β", meaning: "시장 민감도" }] };
  for (const query of ["", "capm", "기대 수익률", "시장민감도"]) assert.equal(formulaMatches(capm, query), true, query);
  assert.equal(formulaMatches(capm, "듀레이션"), false);
});

test("읽은 단원: 깨진 값은 버린다", () => {
  assert.deepEqual(parseRead(`["bond","bond",3]`), ["bond"]);
  for (const raw of [null, "", "{", `{"a":1}`]) assert.deepEqual(parseRead(raw), []);
});
