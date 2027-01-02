/**
 * 빌드가 싣고 나가는 site-info.txt와, 운영 빌드에 빠진 것을 찾는 점검. scripts/site-info.mjs가 쓴다.
 *
 * 서버는 화면을 바꿀 때 site-info.txt를 읽는다(omf-infra terraform/aws-single/server/deploy.sh).
 * 문서 버전을 앱에 그대로 넘겨 가입 동의가 화면과 같은 버전으로 기록되게 하고, 이메일 가입 설정이 서버와 다르면 배포를 멈춘다.
 */
import { siteOrigin } from "../lib/pageMeta.ts";
import { readFeatures } from "./features.ts";
import { OPERATOR_FIELDS, blanksIn, type Env } from "./operator.ts";

type Legal = Pick<typeof import("./legal.ts"), "TERMS_VERSION" | "PRIVACY_VERSION" | "PRIVACY_POLICY" | "TERMS_OF_SERVICE">;

/** 이름=값을 한 줄씩 적는다. 이름은 서버가 앱에 넘기는 환경 변수와 같다. 화면에 이미 공개된 값만 적는다. */
export function siteInfo(env: Env, legal: Legal): string {
  return [
    `FINMATE_LEGAL_TERMS_VERSION=${legal.TERMS_VERSION}`,
    `FINMATE_LEGAL_PRIVACY_VERSION=${legal.PRIVACY_VERSION}`,
    `FINMATE_EMAIL_SIGNUP_ENABLED=${readFeatures(env).emailSignup}`,
  ].map(line => `${line}\n`).join("");
}

/**
 * 운영 빌드에 빠진 것. 없으면 빈 배열이다. 변수의 이름만 적고 값은 적지 않는다.
 * 문서에 [대괄호] 자리가 남았는지를 보므로, 이메일 가입을 받지 않아 문서에 나오지 않는 메일 업체 값은 비어 있어도 된다.
 */
export function releaseProblems(env: Env, legal: Legal): string[] {
  const left = new Set(blanksIn([legal.PRIVACY_POLICY, legal.TERMS_OF_SERVICE]));
  const problems: string[] = [];
  for (const field of OPERATOR_FIELDS) {
    if (!left.delete(field.blank)) continue;
    if (field.key === "effectiveDate") problems.push(`${field.env}: 없거나 YYYY-MM-DD 꼴의 날짜가 아니에요`);
    else if (field.key.startsWith("mailVendor")) problems.push(`${field.env}: 비어 있어요(이메일 가입을 받지 않는 배포라면 VITE_EMAIL_SIGNUP=false로 두면 필요 없어요)`);
    else problems.push(`${field.env}: 비어 있어요`);
  }
  if (left.size > 0) problems.push(`문서에 채우지 않은 자리가 남았어요: ${[...left].join(", ")}`);
  if (!siteOrigin(env.SITE_URL)) problems.push("SITE_URL: 없거나 http(s) 주소가 아니에요");
  return problems;
}
