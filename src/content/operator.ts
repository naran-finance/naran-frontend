/**
 * 운영자 정보. 이용약관과 개인정보 처리방침(legal.ts)의 [대괄호] 자리에 들어가는 값이다.
 *
 * 값은 빌드할 때의 환경 변수에서 읽는다. 배포 워크플로가 같은 이름의 저장소 변수를 넘긴다(.github/workflows/deploy.yml).
 * 비어 있으면 [대괄호] 자리표시가 그대로 보이고, 문서 맨 위에 초안 안내가 뜬다. 운영 빌드는 그런 자리가 남으면 멈춘다(release.ts).
 * 여기 값은 누구나 보는 화면에 나간다. 비밀값이나 공개하지 않을 연락처를 넣지 않는다.
 */

export type Env = Record<string, string | undefined>;

/** 변수를 더하거나 빼면 배포 워크플로와 .env.example도 함께 고친다. 빠뜨리면 operator.test.ts가 실패한다. */
export const OPERATOR_FIELDS = [
  { key: "name", env: "VITE_OPERATOR_NAME", blank: "[운영자 이름]" },
  { key: "email", env: "VITE_OPERATOR_EMAIL", blank: "[연락처 이메일]" },
  { key: "effectiveDate", env: "VITE_LEGAL_EFFECTIVE_DATE", blank: "[시행일]" },
  { key: "officerName", env: "VITE_PRIVACY_OFFICER_NAME", blank: "[보호책임자 이름]" },
  { key: "officerTitle", env: "VITE_PRIVACY_OFFICER_TITLE", blank: "[직책]" },
  { key: "mailVendor", env: "VITE_MAIL_VENDOR_NAME", blank: "[메일 발송 업체]" },
  { key: "mailVendorLocation", env: "VITE_MAIL_VENDOR_LOCATION", blank: "[메일 발송 업체 확정 후 기입]" },
] as const;

export type OperatorKey = (typeof OPERATOR_FIELDS)[number]["key"];
export type OperatorInfo = Record<OperatorKey, string>;

/**
 * 빌드할 때의 환경 변수.
 * Vite는 import.meta.env를 채워 준다. 정적 HTML을 만들 때와 테스트는 Node가 이 파일을 바로 읽으므로 process.env를 본다.
 */
export function buildEnv(): Env {
  const vite = (import.meta as unknown as { env?: Env }).env;
  if (vite) return vite;
  return (globalThis as { process?: { env?: Env } }).process?.env ?? {};
}

/**
 * 시행일. YYYY-MM-DD로 받는다. 이 값이 그대로 문서 버전이 되어 서버의 가입 동의 기록에 남는다(legal.ts).
 * 없거나, 꼴이 다르거나, 달력에 없는 날이면 빈 글을 돌려준다.
 */
export function effectiveDate(env: Env): string {
  const text = (env.VITE_LEGAL_EFFECTIVE_DATE ?? "").trim();
  const time = /^\d{4}-\d{2}-\d{2}$/.test(text) ? Date.parse(`${text}T00:00:00Z`) : NaN;
  // 2027-02-30 같은 날은 다른 날로 바꿔 읽기도 하므로, 다시 적었을 때 같은 날인지 본다.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(text) ? text : "";
}

/** 값이 없거나 공백뿐이면 [대괄호] 자리표시를 돌려준다. 시행일은 "2027년 1월 15일"처럼 풀어 쓴다. */
export function readOperator(env: Env): OperatorInfo {
  const info = {} as OperatorInfo;
  for (const field of OPERATOR_FIELDS) info[field.key] = (env[field.env] ?? "").trim() || field.blank;
  const [year, month, day] = effectiveDate(env).split("-").map(Number);
  info.effectiveDate = year ? `${year}년 ${month}월 ${day}일` : "[시행일]";
  return info;
}

/** 글에 남은 [대괄호] 자리. 문서를 통째로 줘도 안의 글을 모두 훑는다. */
export function blanksIn(value: unknown): string[] {
  if (typeof value === "string") return value.match(/\[[^\]]+\]/g) ?? [];
  if (Array.isArray(value)) return value.flatMap(blanksIn);
  if (value !== null && typeof value === "object") return Object.values(value).flatMap(blanksIn);
  return [];
}

/** 채우지 않은 자리가 하나라도 남았으면 초안이다. 시행일도 자리표시로 남으므로 여기서 함께 걸린다. */
export function isDraft(...documents: unknown[]): boolean {
  return blanksIn(documents).length > 0;
}
