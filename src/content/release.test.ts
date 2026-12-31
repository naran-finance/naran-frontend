import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { FEATURE_ENVS } from "./features.ts";
import { OPERATOR_FIELDS } from "./operator.ts";
import { releaseProblems, siteInfo } from "./release.ts";

const NAMES = [...OPERATOR_FIELDS.map(field => field.env), ...FEATURE_ENVS, "SITE_URL", "SITE_RELEASE"];
/** 간편 로그인만 받는 운영 배포에 넣는 값. 메일 업체는 문서에 나오지 않으므로 넣지 않는다. */
const SOCIAL = {
  VITE_OPERATOR_NAME: "운영자-값",
  VITE_OPERATOR_EMAIL: "contact-값@example.com",
  VITE_LEGAL_EFFECTIVE_DATE: "2027-01-05",
  VITE_PRIVACY_OFFICER_NAME: "책임자-값",
  VITE_PRIVACY_OFFICER_TITLE: "직책-값",
  VITE_EMAIL_SIGNUP: "false",
  SITE_URL: "https://site.example.com",
};
const VALUES = ["운영자-값", "contact-값", "책임자-값", "직책-값", "site.example.com"];

/** 변수를 정한 대로 두고 법률 문서를 새로 읽어 점검한다. */
async function check(env: Record<string, string>, tag: string) {
  for (const name of NAMES) delete process.env[name];
  Object.assign(process.env, env);
  const legal = await import(`./legal.ts?release-${tag}`) as typeof import("./legal.ts");
  return { problems: releaseProblems(env, legal), info: siteInfo(env, legal) };
}

test("간편 로그인만 받는 배포는 운영자, 보호책임자, 문의 메일, 시행일, 사이트 주소가 있으면 내보낼 수 있다", async () => {
  const { problems, info } = await check(SOCIAL, "social");
  assert.deepEqual(problems, []);
  assert.equal(info, "FINMATE_LEGAL_TERMS_VERSION=2027-01-05\nFINMATE_LEGAL_PRIVACY_VERSION=2027-01-05\nFINMATE_EMAIL_SIGNUP_ENABLED=false\n");
});

test("하나라도 비면 그 변수의 이름을 알린다", async () => {
  for (const name of Object.keys(SOCIAL).filter(name => name !== "VITE_EMAIL_SIGNUP")) {
    const { problems } = await check({ ...SOCIAL, [name]: " " }, `no-${name}`);
    assert.equal(problems.length, 1, `${name}: ${problems.join(" / ")}`);
    assert.ok(problems[0].startsWith(`${name}:`), problems[0]);
  }
});

test("모두 비면 빠진 것을 한꺼번에 알리고, 초안 버전과 이메일 가입(기본값)을 적는다", async () => {
  const { problems, info } = await check({}, "empty");
  for (const name of [...OPERATOR_FIELDS.map(field => field.env), "SITE_URL"]) assert.ok(problems.some(line => line.startsWith(`${name}:`)), name);
  assert.match(info, /^FINMATE_LEGAL_TERMS_VERSION=draft-\d{4}-\d{2}-\d{2}\nFINMATE_LEGAL_PRIVACY_VERSION=draft-\d{4}-\d{2}-\d{2}\nFINMATE_EMAIL_SIGNUP_ENABLED=true\n$/);
});

test("시행일의 꼴이 다르면 빠진 것으로 본다", async () => {
  const { problems, info } = await check({ ...SOCIAL, VITE_LEGAL_EFFECTIVE_DATE: "2027년 1월 5일" }, "old-date");
  assert.deepEqual(problems, ["VITE_LEGAL_EFFECTIVE_DATE: 없거나 YYYY-MM-DD 꼴의 날짜가 아니에요"]);
  assert.match(info, /^FINMATE_LEGAL_TERMS_VERSION=draft-/);
});

test("이메일 가입을 받으면 메일 업체도 있어야 하고, 끄는 길을 함께 알린다", async () => {
  const { problems } = await check({ ...SOCIAL, VITE_EMAIL_SIGNUP: "" }, "email-on");
  assert.deepEqual(problems.map(line => line.split(":")[0]), ["VITE_MAIL_VENDOR_NAME", "VITE_MAIL_VENDOR_LOCATION"]);
  for (const line of problems) assert.ok(line.includes("VITE_EMAIL_SIGNUP=false"), line);
});

test("운영자 값을 다 넣어도 문서에 검토할 자리가 남으면 멈춘다", async () => {
  const { problems } = await check({ ...SOCIAL, VITE_USAGE_STATS: "true" }, "stats-on");
  assert.deepEqual(problems, ["문서에 채우지 않은 자리가 남았어요: [사용 통계의 처리 근거와 동의 필요 여부 법률 검토]"]);
});

test("사이트 주소는 http(s) 주소여야 한다", async () => {
  const { problems } = await check({ ...SOCIAL, SITE_URL: "site.example.com" }, "bad-site");
  assert.deepEqual(problems, ["SITE_URL: 없거나 http(s) 주소가 아니에요"]);
});

// 아래는 scripts/site-info.mjs를 그대로 돌려 본다. 빌드가 부르는 것과 같은 명령이다.
const ROOT = fileURLToPath(new URL("../..", import.meta.url));
function run(args: string[], env: Record<string, string>) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !NAMES.includes(name)));
  const result = spawnSync(process.execPath, ["scripts/site-info.mjs", ...args], { cwd: ROOT, env: { ...clean, ...env }, encoding: "utf8" });
  return { status: result.status, out: result.stdout + result.stderr };
}

test("운영 빌드는 빠진 값이 있으면 실패로 끝나고, 이름만 찍는다", () => {
  const { VITE_OPERATOR_NAME: _name, VITE_LEGAL_EFFECTIVE_DATE: _date, ...rest } = SOCIAL;
  const stopped = run(["check"], { ...rest, SITE_RELEASE: "1" });
  assert.equal(stopped.status, 1, stopped.out);
  assert.match(stopped.out, /VITE_OPERATOR_NAME: 비어 있어요/);
  assert.match(stopped.out, /VITE_LEGAL_EFFECTIVE_DATE: /);
  assert.match(stopped.out, /draft를 고르세요/);
  for (const value of VALUES) assert.ok(!stopped.out.includes(value), `값이 찍혔다: ${value}`);

  assert.equal(run(["check"], { ...SOCIAL, SITE_RELEASE: "1" }).status, 0);
});

test("운영 빌드라고 하지 않으면 비어 있어도 빌드한다", () => {
  assert.deepEqual(run(["check"], {}), { status: 0, out: "" });
  assert.deepEqual(run(["check"], { SITE_RELEASE: "0" }), { status: 0, out: "" });
});

test("빌드 끝에 site-info.txt를 dist에 쓴다", () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "site-info-"));
  try {
    const written = run([dist], SOCIAL);
    assert.equal(written.status, 0, written.out);
    assert.equal(fs.readFileSync(path.join(dist, "site-info.txt"), "utf8"), "FINMATE_LEGAL_TERMS_VERSION=2027-01-05\nFINMATE_LEGAL_PRIVACY_VERSION=2027-01-05\nFINMATE_EMAIL_SIGNUP_ENABLED=false\n");
    assert.equal(run([dist], {}).status, 0);
    assert.match(fs.readFileSync(path.join(dist, "site-info.txt"), "utf8"), /^FINMATE_LEGAL_TERMS_VERSION=draft-.*\n.*\nFINMATE_EMAIL_SIGNUP_ENABLED=true\n$/);
  } finally {
    fs.rmSync(dist, { recursive: true, force: true });
  }
});

test("빌드 명령과 배포 워크플로가 점검과 site-info.txt를 빠뜨리지 않는다", () => {
  const read = (file: string) => fs.readFileSync(path.join(ROOT, file), "utf8");
  const scripts = JSON.parse(read("package.json")).scripts as Record<string, string>;
  assert.equal(scripts.prebuild, "node scripts/site-info.mjs check");
  assert.ok(scripts.build.endsWith("&& node scripts/site-info.mjs"), scripts.build);
  const workflow = read(".github/workflows/deploy.yml");
  assert.ok(workflow.includes("SITE_RELEASE: ${{ inputs.draft && '0' || '1' }}"), "초안을 고르지 않으면 운영 빌드여야 한다");
  assert.match(workflow, /draft:\s+description: .*\s+type: boolean\s+default: false/);
  assert.ok(workflow.includes("SITE_URL: ${{ vars.SITE_URL }}"));
});
