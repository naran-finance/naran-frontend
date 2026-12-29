/**
 * 사용 통계 보내기. 바깥 서비스 없이 우리 서버(`POST /events`)로만 보낸다.
 * - 보내는 것은 계약 표의 사건 이름, 화면 경로, 정해 둔 짧은 값뿐이다. 주소의 물음표 뒤, 검색어, 입력한 글, 이메일은 싣지 않는다.
 * - 배포에서 켰을 때만(VITE_USAGE_STATS=true) 모은다. 끄면 방문자 구분 값도 만들지 않는다.
 * - 브라우저가 추적 거부를 알리면 아무것도 쌓지 않고 보내지 않는다.
 * - 방문자 구분 값은 탭이 닫히면 사라진다(sessionStorage).
 * - 사건은 두 곳에서 잡는다: 화면 전환(UsageTracker)과 성공한 API 응답(usageRules).
 *   그 둘로 알 수 없는 것만 부품이 표시한다: 주요 단추는 `data-cta="이름"`, 검색 결과는 `data-search-pick`, 공유는 `track("share")`.
 * 계약: omf-docs/contracts/usage-analytics.md
 */
import { BASE_URL, onResponse } from "../api/client";
import { FEATURES } from "../content/features";
import { guestSummary } from "./guestDaily";
import { refHost, searchKind, usagePath } from "./usagePath";
import { createUsageQueue, sendWith, trackingRefused, type UsageName, type UsageProps } from "./usageQueue";
import { createUsageRules } from "./usageRules";

/** 이 탭에서만 쓰는 값: 방문자 구분 값, 첫 화면을 이미 보냈는지, 오늘의 학습을 보냈다는 표시 */
const KEY = "naran.usage.v1";

interface TabState {
  sid?: string;
  landed?: boolean;
  daily?: string;
}

let memory: TabState = {};

function read(): TabState {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (typeof saved === "object" && saved !== null) memory = { ...memory, ...(saved as TabState) };
  } catch {
    /* 저장소를 못 쓰면 화면이 떠 있는 동안만 기억한다. */
  }
  return memory;
}

function write(changes: TabState) {
  memory = { ...read(), ...changes };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* 위와 같다. */
  }
}

let refused: boolean | null = null;

/** 방문자 구분 값. 통계를 끈 배포이거나 추적 거부면 만들지도 않는다. */
function sid(): string | null {
  refused ??= !FEATURES.usageStats || trackingRefused(navigator, window);
  if (refused) return null;
  const saved = read().sid;
  if (typeof saved === "string" && saved) return saved;
  if (!window.crypto?.getRandomValues) return null;
  const fresh = btoa(String.fromCharCode(...window.crypto.getRandomValues(new Uint8Array(16))))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  write({ sid: fresh });
  return fresh;
}

const queue = createUsageQueue({
  sid,
  later: (run, ms) => {
    const timer = window.setTimeout(run, ms);
    return () => window.clearTimeout(timer);
  },
  send: sendWith(
    typeof navigator.sendBeacon === "function" ? body => navigator.sendBeacon(`${BASE_URL}/events`, body) : null,
    // 응답은 읽지 않는다(늘 204다). 실패하면 버린다.
    body => { void fetch(`${BASE_URL}/events`, { method: "POST", body, keepalive: true, credentials: "include" }).catch(() => {}); },
  ),
});

const rules = createUsageRules({
  store: { get: () => read().daily ?? null, set: daily => write({ daily }) },
  guestDaily: guestSummary,
});

/** 지금 화면의 주소(다듬은 것). 운영 화면이면 null이라 그동안의 사건은 보내지 않는다. */
let page: string | null | undefined;
const currentPage = () => (page === undefined ? usagePath(window.location.pathname) : page);

/** 사건 하나를 줄에 넣는다. 표에 없는 이름과 값은 버려진다. */
export function track(name: UsageName, props?: UsageProps) {
  try {
    queue.add(name, currentPage(), props);
  } catch {
    /* 통계는 화면에 영향을 주지 않는다. */
  }
}

/** 화면이 바뀔 때 라우터 한 곳에서 부른다. 가입 화면으로 들어온 것이면 그것도 적는다. */
export function pageView(pathname: string, state: unknown) {
  const from = page ?? undefined;
  page = usagePath(pathname);
  if (!sid()) return;
  const landed = read().landed === true;
  if (!landed) write({ landed: true });
  track("page_view", landed ? undefined : { ref: refHost(document.referrer, window.location.host) });
  const arrived = typeof state === "object" && state !== null ? (state as { tab?: unknown; from?: unknown }) : null;
  if (page === "/login" && arrived?.tab === "signup") {
    track("signup_view", { from: (typeof arrived.from === "string" ? usagePath(arrived.from) : null) ?? from });
  }
}

let started = false;

/** 응답 관찰, 눌림 듣기, 떠날 때 보내기를 한 번만 건다. */
export function startUsage() {
  if (started || !FEATURES.usageStats) return;
  started = true;

  onResponse((method, path, body) => {
    if (!sid()) return;
    for (const event of rules(method, path, body, currentPage() ?? "")) track(event.name as UsageName, event.props);
  });

  document.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : null;
    const cta = target?.closest<HTMLElement>("[data-cta]");
    if (cta) track("cta", { id: cta.dataset.cta });
    const picked = target?.closest("[data-search-pick] a");
    if (picked) track("search", { kind: searchKind(picked.getAttribute("href")) });
  }, true);

  // 탭을 닫거나 다른 곳으로 갈 때 남은 것을 보낸다. 휴대폰에서는 pagehide가 안 올 수 있어 둘 다 듣는다.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") queue.flush(true); });
  window.addEventListener("pagehide", () => queue.flush(true));
}
