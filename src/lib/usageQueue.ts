/**
 * 사용 사건을 모아 두었다가 묶어서 보내는 줄. 브라우저에 기대지 않아 단위 테스트로 지킨다.
 * 계약: omf-docs/contracts/usage-analytics.md
 */

export type UsageValue = string | number | boolean;
export type UsageProps = Record<string, UsageValue | null | undefined>;

export interface UsageEvent {
  name: string;
  path: string;
  props?: Record<string, UsageValue>;
}

/** 계약의 사건 표. 여기 없는 이름과 키는 보내지 않는다(서버도 버린다). */
export const USAGE_EVENTS = {
  page_view: ["ref"],
  signup_view: ["from"],
  signup_done: ["method"],
  login_done: ["method"],
  welcome_done: ["focus", "days"],
  daily_start: ["track"],
  daily_done: ["track", "correct"],
  concept_open: ["slug"],
  concept_pass: ["slug"],
  cert_answer: ["subject", "correct"],
  exam_start: ["passed"],
  exam_done: ["passed"],
  lab_start: ["kind"],
  lab_done: ["kind"],
  search: ["kind"],
  share: ["kind"],
  cta: ["id"],
} as const;

export type UsageName = keyof typeof USAGE_EVENTS;

/** 한 번에 보내는 사건 수와 본문 크기. 서버가 받는 한도와 같다. */
export const MAX_BATCH = 20;
export const MAX_BODY_BYTES = 4096;
/** 사건이 덜 모여도 이만큼 지나면 보낸다. */
export const FLUSH_MS = 5000;

const SID = /^[A-Za-z0-9_-]{16,40}$/;
/** 종류를 가리키는 짧은 이름만 통과한다. 문장, 메일 주소, 주소의 물음표 뒤는 걸러진다. */
const VALUE = /^[\p{L}\p{N} ._:/+-]{1,40}$/u;
const PATH = /^\/[A-Za-z0-9_:/-]{0,119}$/;

/** 브라우저가 추적 거부를 알렸는지(Global Privacy Control, Do Not Track). */
export function trackingRefused(navigatorLike: object, windowLike: object = {}): boolean {
  const nav = navigatorLike as { globalPrivacyControl?: unknown; doNotTrack?: unknown; msDoNotTrack?: unknown };
  const win = windowLike as { doNotTrack?: unknown };
  const on = (value: unknown) => value === "1" || value === "yes";
  return nav.globalPrivacyControl === true || on(nav.doNotTrack) || on(nav.msDoNotTrack) || on(win.doNotTrack);
}

/** 표에 있는 이름과 키, 받는 모양의 값만 남긴다. 보낼 수 없는 사건이면 null이다. */
export function cleanEvent(name: string, path: string | null, props?: UsageProps): UsageEvent | null {
  if (!Object.prototype.hasOwnProperty.call(USAGE_EVENTS, name) || !path || !PATH.test(path) || path.startsWith("//")) return null;
  const allowed: readonly string[] = USAGE_EVENTS[name as UsageName];
  const kept: Record<string, UsageValue> = {};
  for (const key of allowed) {
    const value = props?.[key];
    if (typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value))) kept[key] = value;
    else if (typeof value === "string" && VALUE.test(value.trim())) kept[key] = value.trim();
  }
  return Object.keys(kept).length > 0 ? { name, path, props: kept } : { name, path };
}

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** 사건을 요청 본문으로 나눈다. 본문 하나에 스무 건, 4KB까지다. */
export function toBodies(sid: string, events: UsageEvent[]): string[] {
  const bodies: string[] = [];
  let batch: UsageEvent[] = [];
  const close = () => {
    if (batch.length > 0) bodies.push(JSON.stringify({ sid, events: batch }));
    batch = [];
  };
  for (const event of events) {
    if (bytes(JSON.stringify({ sid, events: [event] })) > MAX_BODY_BYTES) continue;
    if (batch.length >= MAX_BATCH || bytes(JSON.stringify({ sid, events: [...batch, event] })) > MAX_BODY_BYTES) close();
    batch.push(event);
  }
  close();
  return bodies;
}

export interface QueueOptions {
  /** 본문 하나를 보낸다. leaving이면 화면을 떠나는 중이다. 실패해도 줄은 다시 받지 않는다. */
  send: (body: string, leaving: boolean) => void;
  /** 방문자 구분 값. 추적 거부이거나 만들 수 없으면 null이고, 그러면 아무것도 쌓지 않는다. */
  sid: () => string | null;
  /** ms 뒤에 한 번 부른다. 돌려준 함수는 그 약속을 취소한다. */
  later: (run: () => void, ms: number) => () => void;
}

export function createUsageQueue({ send, sid, later }: QueueOptions) {
  let waiting: UsageEvent[] = [];
  let cancel: (() => void) | null = null;

  /** 모아 둔 것을 보낸다. 보내지 못한 것은 버린다. 다시 보내려고 쌓아 두지 않는다. */
  function flush(leaving = false) {
    cancel?.();
    cancel = null;
    const events = waiting;
    waiting = [];
    const id = sid();
    if (!id || !SID.test(id)) return;
    for (const body of toBodies(id, events)) {
      try {
        send(body, leaving);
      } catch {
        /* 통계는 화면에 영향을 주지 않는다. */
      }
    }
  }

  function add(name: string, path: string | null, props?: UsageProps) {
    if (!sid()) return;
    const event = cleanEvent(name, path, props);
    if (!event) return;
    waiting.push(event);
    if (waiting.length >= MAX_BATCH) flush();
    else cancel ??= later(() => { cancel = null; flush(); }, FLUSH_MS);
  }

  return { add, flush, size: () => waiting.length };
}

/**
 * 떠날 때는 sendBeacon을 먼저 쓰고, 안 되면 fetch(keepalive)로 보낸다.
 * @param beacon 브라우저가 맡아 주면 true. sendBeacon이 없으면 null
 */
export function sendWith(beacon: ((body: string) => boolean) | null, post: (body: string) => void) {
  return (body: string, leaving: boolean) => {
    if (leaving && beacon) {
      try {
        if (beacon(body)) return;
      } catch {
        /* 아래에서 fetch로 보낸다. */
      }
    }
    post(body);
  };
}
