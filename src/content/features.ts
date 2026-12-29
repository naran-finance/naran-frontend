/**
 * 배포마다 켜고 끄는 것. 화면과 법률 문서(legal.ts)가 같은 값을 봐서, 받지 않는 정보를 받는다고 적거나 그 반대가 되지 않게 한다.
 * 빌드할 때 정해지며 공개되는 값이다. 서버에도 같은 뜻의 설정이 있어 화면을 거치지 않은 요청도 막는다(omf-docs contracts/runtime.md).
 */
import { buildEnv, type Env } from "./operator.ts";

/** 변수를 더하거나 빼면 배포 워크플로와 .env.example도 함께 고친다. 빠뜨리면 features.test.ts가 실패한다. */
export const FEATURE_ENVS = ["VITE_EMAIL_SIGNUP", "VITE_AI_TRANSFER", "VITE_USAGE_STATS"] as const;

export interface Features {
  /** 이메일과 비밀번호로 가입할 수 있는지. 끄면 간편 로그인만 받고 회원에게 메일을 보내지 않는다. 서버는 FINMATE_EMAIL_SIGNUP_ENABLED */
  emailSignup: boolean;
  /** 동의한 회원의 진단 답변과 질문을 Anthropic(미국)에 보내 AI 설명을 만드는지. 서버에 ANTHROPIC_API_KEY를 넣을 때 함께 켠다 */
  aiTransfer: boolean;
  /** 어떤 화면이 쓰이는지 우리 서버에 모으는지(lib/usage.ts). 회원 번호가 붙으므로 처리 근거를 확인한 뒤에만 켠다. 서버는 FINMATE_USAGE_MAX_EVENTS_PER_DAY */
  usageStats: boolean;
}

function flag(value: string | undefined, fallback: boolean): boolean {
  const text = (value ?? "").trim().toLowerCase();
  return text === "" ? fallback : text === "true";
}

export function readFeatures(env: Env): Features {
  return {
    emailSignup: flag(env.VITE_EMAIL_SIGNUP, true),
    aiTransfer: flag(env.VITE_AI_TRANSFER, false),
    usageStats: flag(env.VITE_USAGE_STATS, false),
  };
}

export const FEATURES = readFeatures(buildEnv());
