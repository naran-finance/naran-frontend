import { useEffect } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { locate } from "../../content/nav";

/** 메뉴에 없거나 메뉴 이름과 제목이 다른 화면. 나머지는 메뉴 이름을 그대로 쓴다. */
const TITLES: [string, string][] = [
  ["/lab", "투자 실험실"],
  ["/courses/mine", "내게 맞춘 순서"],
  ["/funds/:code", "상품 상세"],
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
  ["/welcome", "학습 목표 정하기"],
  ["/admin/glossary", "용어 관리"],
  ["/admin/learning", "학습 개념 관리"],
  ["/admin/cert", "투운사 문항 검수"],
  ["/admin/*", "운영 현황"],
  ["/styleguide", "화면 부품 안내"],
];

/** 화면을 옮길 때마다 브라우저 탭 제목을 바꾼다. */
export default function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const title = TITLES.find(([pattern]) => matchPath(pattern, pathname))?.[1] ?? locate(pathname)?.page.label;
    document.title = pathname === "/" ? "나란, 하루 5문제로 배우는 금융" : `${title ?? "없는 화면"} | 나란`;
  }, [pathname]);
  return null;
}
