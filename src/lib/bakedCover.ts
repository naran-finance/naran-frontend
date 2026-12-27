/**
 * 빌드할 때 넣은 정적 본문(scripts/prerender.mjs)을 언제 앱 화면으로 바꿀지 정한다.
 *
 * 앱이 뜨자마자 바꾸면 읽던 글이 뼈대 그림으로 바뀌었다가 내용이 다시 나타난다. 서버가 잠들어 있으면 그 사이가 10초를 넘는다.
 * 그래서 앱이 뒤에서 그리는 동안 정적 본문을 그대로 두고, 앱이 내용을 보여 줄 수 있을 때 한 번에 바꾼다.
 * 서버에 닿지 못해 앱이 내용을 그리지 못한 때에는 바꾸지 않는다. 읽을 수 있는 글이 오류 안내보다 낫고,
 * 화면을 그려 보는 검색 수집기(robots.txt가 /api/를 막고 있다)도 그 글을 읽는다.
 */

export interface CoverSigns {
  /** 앱이 화면 제목(h1)을 그렸다. 화면 코드를 불러오는 동안에는 없다. */
  heading: boolean;
  /** 앱이 없는 화면이나 오류 화면을 그렸다. */
  lost: boolean;
  /** 앱 안에 아직 불러오는 중이라고 표시한 곳이 있다. */
  busy: boolean;
  /** 답을 기다리는 API 요청이 있다. */
  pending: boolean;
  /** 이 화면의 내용이 든 응답을 받았다. */
  mainLoaded: boolean;
  /** 서버에 닿지 못하고 있다. */
  unreachable: boolean;
  /** 정적 본문을 둔 지 오래됐다(OVERDUE_MS). */
  overdue: boolean;
}

/** 응답이 화면에 그려질 틈 */
export const COMMIT_MS = 50;
/** 내용은 왔는데 화면의 다른 구역이 아직 불러오는 중일 때 더 기다려 주는 시간 */
export const SIDE_WAIT_MS = 1500;
/** 어떤 응답이 내용인지 모를 때, 앱이 조용해진 뒤 지켜보는 시간 */
export const SETTLE_MS = 400;
/** 이만큼 지나면 화면 제목을 찾지 못해도, 앱이 조용하고 서버에 닿고 있으면 바꾼다. 멀쩡한 앱을 가려 두지 않으려는 것이다. */
export const OVERDUE_MS = 10_000;

/**
 * 지금 형편이 이어지면 몇 ms 뒤에 앱 화면으로 바꿀지. null이면 바꾸지 않고 더 지켜본다.
 * wait는 정적 본문을 만들 때 쓴 응답의 API 경로다. 응답 없이 그리는 화면(가이드, 약관)은 빈 글자다.
 */
export function revealAfter(wait: string, signs: CoverSigns): number | null {
  if (signs.lost) return null;
  const quiet = !signs.busy && !signs.pending && !signs.unreachable;
  if (!signs.heading) return signs.overdue && quiet ? COMMIT_MS : null;
  if (wait === "" || signs.mainLoaded) return signs.busy ? SIDE_WAIT_MS : COMMIT_MS;
  // 내용이 든 응답을 보지 못했다. 화면이 다른 API를 쓰게 바뀌었을 수 있으니, 불러오는 곳이 없고 서버에 닿고 있으면 바꾼다.
  return quiet ? SETTLE_MS : null;
}
