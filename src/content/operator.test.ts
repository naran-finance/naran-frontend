import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { legalPage } from "../lib/prerender/pages.ts";
import { OPERATOR_FIELDS, blanksIn, effectiveDate, isDraft, readOperator } from "./operator.ts";

const NAMES = OPERATOR_FIELDS.map(field => field.env);
const FILLED = { ...Object.fromEntries(OPERATOR_FIELDS.map(field => [field.env, `값-${field.key}`])), VITE_LEGAL_EFFECTIVE_DATE: "2027-01-05" };
const BLANKS = OPERATOR_FIELDS.map(field => field.blank);

/** 운영자 변수를 정한 대로 두고 법률 문서를 새로 읽는다. 주소 뒤의 꼬리표가 다르면 문서를 다시 만든다. */
async function legalWith(env: Record<string, string>, tag: string) {
  for (const name of NAMES) delete process.env[name];
  Object.assign(process.env, env);
  return await import(`./legal.ts?${tag}`) as typeof import("./legal.ts");
}

test("값이 없으면 자리표시가 그대로 나온다", () => {
  const info = readOperator({});
  assert.deepEqual(OPERATOR_FIELDS.map(field => info[field.key]), BLANKS);
});

test("공백뿐인 값은 없는 값으로 본다", () => {
  const info = readOperator({ VITE_OPERATOR_NAME: "   ", VITE_OPERATOR_EMAIL: "" });
  assert.equal(info.name, "[운영자 이름]");
  assert.equal(info.email, "[연락처 이메일]");
});

test("값을 주면 앞뒤 공백을 떼고 그 값을 쓴다", () => {
  const info = readOperator({ ...FILLED, VITE_OPERATOR_NAME: "  홍길동  " });
  assert.equal(info.name, "홍길동");
  assert.equal(info.mailVendorLocation, "값-mailVendorLocation");
  assert.equal(info.effectiveDate, "2027년 1월 5일");
  assert.deepEqual(blanksIn(info), []);
});

test("시행일은 YYYY-MM-DD로 적은 있는 날짜만 받는다", () => {
  const read = (value: string) => effectiveDate({ VITE_LEGAL_EFFECTIVE_DATE: value });
  assert.equal(read(" 2027-01-05 "), "2027-01-05");
  assert.equal(read("2028-02-29"), "2028-02-29");
  for (const wrong of ["", "2027년 1월 5일", "2027-1-5", "27-01-05", "2027/01/05", "2027-02-30", "2027-13-01", "2027-01-05T00:00", "draft-2027-01-05"]) {
    assert.equal(read(wrong), "", wrong);
    assert.equal(readOperator({ VITE_LEGAL_EFFECTIVE_DATE: wrong }).effectiveDate, "[시행일]", wrong);
  }
});

test("변수 이름과 자리표시는 겹치지 않는다", () => {
  assert.equal(new Set(NAMES).size, NAMES.length);
  assert.equal(new Set(BLANKS).size, BLANKS.length);
  for (const name of NAMES) assert.match(name, /^VITE_[A-Z_]+$/);
});

test("문서 안쪽의 글까지 훑어 남은 자리를 찾는다", () => {
  const doc = { title: "제목", sections: [{ blocks: [{ text: "가 [하나] 나" }, { rows: [["다", "[둘] 라 [셋]"]] }] }], count: 3, none: null };
  assert.deepEqual(blanksIn(doc), ["[하나]", "[둘]", "[셋]"]);
  assert.equal(isDraft(doc), true);
  assert.equal(isDraft({ title: "제목", items: ["다 채움"] }, { text: "배열[0]처럼 닫는 괄호 앞이 비지 않은 글도 자리로 본다" }), true);
  assert.equal(isDraft({ title: "제목", items: ["다 채움"] }, { text: "남은 자리 없음" }), false);
});

test("값을 모두 비우면 두 문서에 운영자 자리표시가 보이고 초안이다", async () => {
  const legal = await legalWith({}, "empty");
  const left = blanksIn([legal.PRIVACY_POLICY, legal.TERMS_OF_SERVICE]);
  for (const blank of BLANKS) assert.ok(left.includes(blank), `${blank}이 문서에 없다`);
  assert.equal(legal.PRIVACY_POLICY.effectiveDate, "[시행일]");
  assert.equal(legal.TERMS_OF_SERVICE.effectiveDate, "[시행일]");
  assert.equal(legal.LEGAL_IS_DRAFT, true);
  assert.equal(legal.TERMS_VERSION, legal.DRAFT_VERSION);
  assert.equal(legal.PRIVACY_POLICY.version, legal.DRAFT_VERSION);
});

test("값을 모두 채우면 운영자 자리표시가 문서에서 사라진다", async () => {
  const legal = await legalWith(FILLED, "filled");
  const left = blanksIn([legal.PRIVACY_POLICY, legal.TERMS_OF_SERVICE]);
  for (const blank of BLANKS) assert.ok(!left.includes(blank), `${blank}이 문서에 남았다`);
  assert.equal(legal.TERMS_OF_SERVICE.effectiveDate, "2027년 1월 5일");
  assert.equal(legal.TERMS_OF_SERVICE.version, "2027-01-05", "시행일이 곧 문서 버전이다");
  assert.equal(legal.PRIVACY_POLICY.version, "2027-01-05");
  assert.deepEqual(blanksIn(legal.TERMS_OF_SERVICE), [], "약관에는 운영자 값 말고 다른 자리가 없다");
  // 처리방침 본문의 확인, 검토 표시는 글을 고쳐야 없어진다. 남아 있는 동안에는 초안이다.
  assert.equal(legal.LEGAL_IS_DRAFT, left.length > 0);
});

test("시행일 하나만 비어도 초안이다", async () => {
  const rest = { ...FILLED };
  delete rest.VITE_LEGAL_EFFECTIVE_DATE;
  const legal = await legalWith(rest, "no-date");
  assert.equal(legal.TERMS_OF_SERVICE.effectiveDate, "[시행일]");
  assert.equal(isDraft(legal.TERMS_OF_SERVICE), true);
  assert.equal(legal.LEGAL_IS_DRAFT, true);
  assert.equal(legal.TERMS_OF_SERVICE.version, legal.DRAFT_VERSION);
});

test("초안 버전은 draft-날짜 꼴이라 시행일로 만든 버전과 겹치지 않는다", async () => {
  const legal = await legalWith({}, "draft-version");
  assert.match(legal.DRAFT_VERSION, /^draft-\d{4}-\d{2}-\d{2}$/);
});

test("정적 HTML은 초안 안내를 받았을 때만 넣는다", async () => {
  const legal = await legalWith(FILLED, "static");
  const withNotice = legalPage(legal.TERMS_OF_SERVICE, legal.LEGAL_DRAFT_NOTICE).main.html;
  const without = legalPage(legal.TERMS_OF_SERVICE, null).main.html;
  assert.ok(withNotice.includes(`<p class="pre-note">${legal.LEGAL_DRAFT_NOTICE}</p>`));
  assert.ok(!without.includes("pre-note"));
  assert.ok(without.includes("값-name"), "운영자 이름이 정적 HTML에도 들어간다");
  assert.equal(withNotice.replace(`<p class="pre-note">${legal.LEGAL_DRAFT_NOTICE}</p>`, ""), without);
});

test("배포 워크플로와 .env.example이 운영자 변수를 빠짐없이 담는다", () => {
  const read = (file: string) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
  const workflow = read(".github/workflows/deploy.yml");
  const example = read(".env.example");
  for (const name of NAMES) {
    assert.ok(workflow.includes(`${name}: \${{ vars.${name} }}`), `deploy.yml이 ${name}을 넘기지 않는다`);
    assert.match(example, new RegExp(`^${name}=$`, "m"), `.env.example에 ${name}= 줄이 없다(값은 적지 않는다)`);
  }
});
