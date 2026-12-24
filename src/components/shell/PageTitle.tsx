import { useEffect } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { onResponse } from "../../api/client";
import { locate } from "../../content/nav";
import { applyHead, baked } from "../../lib/pageHead";
import { SITE_DESCRIPTION, cleanPath, pageOfResponse, pageTitle, responseMeta, staticMeta, type PageMeta } from "../../lib/pageMeta";

/** 메뉴에 없거나 메뉴 이름과 제목이 다른 화면. 나머지는 메뉴 이름을 그대로 쓴다. */
const TITLES: [string, string][] = [
  ["/lab", "투자 실험실"],
  ["/courses/mine", "내게 맞춘 순서"],
  ["/academy/cert-lab/notes/:slug", "핵심 정리"],
  ["/academy/cert-lab/questions/:id", "투운사 문제"],
  ["/funds/:code", "상품 상세"],
  ["/market/calendar/:id", "경제 일정 상세"],
  ["/glossary/:slug", "용어 풀이"],
  ["/replay/:sessionId", "차트 복기 진행"],
  ["/diagnosis", "성향 진단"],
  ["/result/:assessmentId", "진단 결과"],
  ["/explore/:assessmentId", "성향별 상품 분류"],
  ["/product/:productId", "상품 구조 살펴보기"],
  ["/history", "진단 이력"],
  ["/login", "로그인"],
  ["/oauth/callback", "간편 로그인"],
  ["/forgot-password", "비밀번호 찾기"],
  ["/reset-password", "새 비밀번호 정하기"],
  ["/verify-email", "이메일 확인"],
  ["/mail-settings", "알림 메일 설정"],
  ["/welcome", "학습 목표 정하기"],
  ["/admin/community", "운영팀 글"],
  ["/admin/glossary", "용어 관리"],
  ["/admin/learning", "학습 개념 관리"],
  ["/admin/cert", "투운사 문항 검수"],
  ["/admin/*", "운영 현황"],
  ["/styleguide", "화면 부품 안내"],
];

/**
 * 응답을 받아야 제목을 알 수 있는 화면(용어, 개념, 과정)의 제목과 설명. 한 번 알게 된 것은 다시 올 때 바로 쓴다.
 * 빌드할 때 만든 정적 HTML로 열렸으면 거기 적힌 것부터 넣어 두어, 응답이 오기 전에 제목이 바뀌지 않게 한다.
 */
const learned = new Map<string, PageMeta>(baked ? [[baked.path, baked.meta]] : []);

function metaOf(pathname: string): PageMeta {
  const known = learned.get(cleanPath(pathname)) ?? staticMeta(pathname);
  if (known) return known;
  const title = TITLES.find(([pattern]) => matchPath(pattern, pathname))?.[1] ?? locate(pathname)?.page.label;
  return { title: pageTitle(title ?? "없는 화면"), description: SITE_DESCRIPTION };
}

/** 화면을 옮길 때마다 브라우저 탭 제목과 검색 결과에 나오는 설명, 대표 주소를 바꾼다. */
export default function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    applyHead(metaOf(pathname), pathname);
  }, [pathname]);
  useEffect(() => onResponse((method, apiPath, body) => {
    if (method !== "GET") return;
    // 지금 화면이 아닌 것도 적어 둔다. 화면이 미리 받아 둔 개념은 열 때 요청이 다시 나가지 않는다.
    const target = pageOfResponse(apiPath);
    const meta = target && responseMeta(target, apiPath, body);
    if (!meta) return;
    learned.set(target, meta);
    if (cleanPath(window.location.pathname) === target) applyHead(meta, target);
  }), []);
  return null;
}
