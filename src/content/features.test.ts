import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { FEATURE_ENVS, readFeatures } from "./features.ts";
import { OPERATOR_FIELDS, blanksIn } from "./operator.ts";

const FILLED = { ...Object.fromEntries(OPERATOR_FIELDS.map(field => [field.env, `값-${field.key}`])), VITE_LEGAL_EFFECTIVE_DATE: "2027-01-05" };

async function legalWith(env: Record<string, string>, tag: string) {
  for (const name of FEATURE_ENVS) delete process.env[name];
  Object.assign(process.env, FILLED, env);
  const legal = await import(`./legal.ts?features-${tag}`) as typeof import("./legal.ts");
  return { legal, privacy: JSON.stringify(legal.PRIVACY_POLICY), terms: JSON.stringify(legal.TERMS_OF_SERVICE) };
}

test("비우면 이메일 가입은 켜고 AI 전송과 사용 통계는 끈다. true라고 적어야만 켜진다", () => {
  assert.deepEqual(readFeatures({}), { emailSignup: true, aiTransfer: false, usageStats: false });
  assert.deepEqual(readFeatures({ VITE_EMAIL_SIGNUP: " ", VITE_AI_TRANSFER: "", VITE_USAGE_STATS: " " }), { emailSignup: true, aiTransfer: false, usageStats: false });
  assert.deepEqual(readFeatures({ VITE_EMAIL_SIGNUP: "false", VITE_AI_TRANSFER: "TRUE", VITE_USAGE_STATS: "true" }), { emailSignup: false, aiTransfer: true, usageStats: true });
  assert.deepEqual(readFeatures({ VITE_EMAIL_SIGNUP: "no", VITE_AI_TRANSFER: "yes", VITE_USAGE_STATS: "1" }), { emailSignup: false, aiTransfer: false, usageStats: false });
});

test("간편 로그인만 받으면 처리방침이 이메일, 비밀번호, 메일 업체를 적지 않는다", async () => {
  const { legal, privacy, terms } = await legalWith({ VITE_EMAIL_SIGNUP: "false" }, "social");
  assert.ok(privacy.includes("회원의 이메일 주소는 수집하지 않으며"));
  for (const word of ["비밀번호", "값-mailVendor", "메일 확인 링크", "주간 리포트 메일", "답장 받을 이메일"]) {
    assert.ok(!privacy.includes(word), `처리방침에 '${word}'이 남았다`);
  }
  assert.ok(!terms.includes("비밀번호"), "약관에 비밀번호가 남았다");
  assert.ok(!legal.OAUTH_SIGNUP_PRIVACY_SUMMARY.items.includes("이메일"));
});

test("이메일 가입을 받으면 이메일과 메일 업체를 적는다", async () => {
  const { legal, privacy } = await legalWith({}, "email");
  for (const word of ["이메일 주소, 비밀번호", "값-mailVendor", "메일 확인 링크", "주간 리포트 메일"]) assert.ok(privacy.includes(word), word);
  assert.ok(legal.OAUTH_SIGNUP_PRIVACY_SUMMARY.items.includes("이메일"));
});

test("AI 전송을 끄면 국외 이전 표가 없고, 켜면 받는 곳과 거부 방법을 적는다", async () => {
  const off = await legalWith({}, "ai-off");
  assert.ok(!(off.privacy + off.terms).includes("Anthropic"));
  assert.ok(off.privacy.includes("국외 업체에 맡기거나 보내지 않습니다"));
  assert.ok(off.terms.includes("지금은 생성형 인공지능을 쓰지 않습니다"));

  const on = await legalWith({ VITE_AI_TRANSFER: "true" }, "ai-on");
  for (const word of ["Anthropic, PBC", "privacy@anthropic.com", "동의하지 않아도 가입하고"]) assert.ok(on.privacy.includes(word), word);
  assert.ok(!on.privacy.includes("국외 업체에 맡기거나 보내지 않습니다"));
});

test("사용 통계를 끄면 모은다고 적지 않고, 운영자 정보를 채우면 남는 빈칸이 없다", async () => {
  const { legal, privacy } = await legalWith({ VITE_EMAIL_SIGNUP: "false" }, "stats-off");
  assert.ok(privacy.includes("어떤 화면을 보는지 통계로 모으지도 않습니다"));
  const summaries = JSON.stringify([legal.SIGNUP_PRIVACY_SUMMARY, legal.OAUTH_SIGNUP_PRIVACY_SUMMARY]);
  for (const word of ["사용 통계", "방문자 구분 값", "이용 현황"]) assert.ok(!(privacy + summaries).includes(word), `'${word}'이 남았다`);
  assert.ok(privacy.includes("화면 오류는 같은 오류가 마지막으로 난 뒤 30일"), "화면 오류는 계속 모으므로 적는다");
  assert.deepEqual(blanksIn([legal.PRIVACY_POLICY, legal.TERMS_OF_SERVICE]), []);
});

test("사용 통계를 켜면 항목과 거부 방법을 적고, 검토할 자리가 하나 남는다", async () => {
  const { legal, privacy } = await legalWith({ VITE_EMAIL_SIGNUP: "false", VITE_USAGE_STATS: "true" }, "stats-on");
  for (const word of ["방문자 구분 값(탭마다", "Global Privacy Control", "회원 번호를 바로 지워"]) assert.ok(privacy.includes(word), word);
  assert.ok(legal.OAUTH_SIGNUP_PRIVACY_SUMMARY.items.includes("사용 통계"));
  assert.deepEqual(blanksIn([legal.PRIVACY_POLICY, legal.TERMS_OF_SERVICE]), ["[사용 통계의 처리 근거와 동의 필요 여부 법률 검토]"]);
});

test("글꼴을 바깥에서 받지 않는다", () => {
  const read = (file: string) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
  for (const file of ["index.html", "firebase.json", "src/content/legal.ts"]) assert.doesNotMatch(read(file), /jsdelivr|fonts\.(googleapis|gstatic)/, file);
});

test("배포 워크플로와 .env.example이 켜고 끄는 변수를 빠짐없이 담는다", () => {
  const read = (file: string) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
  for (const name of FEATURE_ENVS) {
    assert.ok(read(".github/workflows/deploy.yml").includes(`${name}: \${{ vars.${name} }}`), `deploy.yml이 ${name}을 넘기지 않는다`);
    assert.match(read(".env.example"), new RegExp(`^${name}=$`, "m"), `.env.example에 ${name}= 줄이 없다`);
  }
});
