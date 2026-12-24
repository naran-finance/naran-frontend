/**
 * 빌드할 때 넣은 정적 본문을, 앱이 내용을 보여 줄 수 있을 때까지 그대로 둔다(브라우저 쪽).
 * 언제 바꿀지는 bakedCover.ts가 정하고, 여기서는 화면과 요청을 지켜보다가 그때 바꾼다.
 */
import { onResponse } from "../api/client";
import { apiActivity } from "./apiActivity";
import { OVERDUE_MS, revealAfter } from "./bakedCover";
import { cleanPath, responseMeta } from "./pageMeta";

/** 화면을 그리기 전에 한 번 부른다. 이 주소의 정적 본문이 없으면(여러 주소가 함께 받는 틀이면) 아무 일도 하지 않는다. */
export function holdBaked() {
  const root = document.getElementById("root");
  const found = root?.querySelector<HTMLElement>(":scope > [data-baked]");
  if (!root || !found || found.dataset.baked !== cleanPath(window.location.pathname)) return;
  // #이 붙은 주소는 앱이 그 항목이 보이게 화면을 옮긴다(useScrollMemory). 보이지 않는 화면에서는 옮길 수 없으니 곧바로 앱에 넘긴다.
  if (window.location.hash.length > 1) return;
  const cover: HTMLElement = found;
  const wait = cover.dataset.wait ?? "";

  // 앱은 #root를 비우고 그린다. 정적 본문을 그 밖으로 옮기고, 앱은 보이지 않는 채로 뒤에서 그리게 한다(prerender.css).
  // 옮기면 늦게 나타나는 움직임이 처음부터 다시 돈다. 아직 나타나기 전이면 가던 데서 잇고, 이미 보이면 끈다.
  const elapsed = cover.getAnimations?.()[0]?.currentTime;
  root.after(cover);
  const restarted = cover.getAnimations?.()[0];
  if (restarted && typeof elapsed === "number") restarted.currentTime = elapsed;
  else cover.style.animation = "none";
  document.documentElement.classList.add("baked-hold");

  const since = performance.now();
  let mainLoaded = false;
  let due = Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const look = () => {
    // 앱이 다른 주소로 넘겼으면 정적 본문은 더는 이 화면의 것이 아니다.
    if (cleanPath(window.location.pathname) !== cover.dataset.baked) {
      reveal();
      return;
    }
    const requests = apiActivity.state();
    const after = revealAfter(wait, {
      heading: root.querySelector("h1") !== null,
      lost: root.querySelector(".lost") !== null,
      busy: root.querySelector('[aria-busy="true"]') !== null,
      pending: requests.waitingSince !== null,
      mainLoaded,
      unreachable: requests.unreachable,
      overdue: performance.now() - since >= OVERDUE_MS,
    });
    if (after === null) {
      clearTimeout(timer);
      due = Infinity;
      return;
    }
    const at = performance.now() + after;
    if (at >= due) return;
    clearTimeout(timer);
    due = at;
    timer = setTimeout(reveal, after);
  };

  const observer = new MutationObserver(look);
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-busy"] });
  const overdue = setTimeout(look, OVERDUE_MS);
  const stops = [
    onResponse((method, apiPath, body) => {
      if (method !== "GET" || mainLoaded) return;
      // 회원에게는 같은 내용이 다른 경로(/me/…)로 오기도 한다. 화면 제목을 정하는 규칙으로도 알아본다.
      if (apiPath !== wait && responseMeta(window.location.pathname, apiPath, body) === null) return;
      mainLoaded = true;
      look();
    }),
    apiActivity.subscribe(look),
  ];

  function reveal() {
    clearTimeout(timer);
    clearTimeout(overdue);
    observer.disconnect();
    for (const stop of stops) stop();
    window.removeEventListener("popstate", reveal);
    cover.remove();
    document.documentElement.classList.remove("baked-hold");
  }
  // 뒤로 가기로 주소가 바뀌면 정적 본문은 더는 이 화면의 것이 아니다.
  window.addEventListener("popstate", reveal);
}
