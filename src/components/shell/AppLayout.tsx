import { Suspense, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { onRecordsCleared } from "../../lib/personalRecords";
import ErrorBoundary from "../ErrorBoundary";
import { PageSkeleton } from "../Skeleton";
import AllMenu from "./AllMenu";
import AnnouncementBar from "./AnnouncementBar";
import Dock from "./Dock";
import Footer from "./Footer";
import Header from "./Header";
import SectionTabs from "./SectionTabs";
import WakeNotice from "./WakeNotice";
import { useScrollMemory } from "./useScrollMemory";
import "../../styles/shell.css";

/** 모든 화면을 감싸는 틀. 화면을 옮겨도 머리글과 메뉴는 그대로 있고 가운데 내용만 바뀐다. */
export default function AppLayout() {
  const { pathname } = useLocation();
  const content = useRef<HTMLDivElement>(null);
  const shown = useRef(pathname);
  useScrollMemory(content);

  // 로그아웃하며 기록을 지우면 보던 화면도 새로 그린다. 화면이 들고 있던 앞사람의 값이 남지 않게 한다.
  const [round, setRound] = useState(0);
  useEffect(() => onRecordsCleared(() => setRound(value => value + 1)), []);

  // 메뉴에서 화면을 옮기면 키보드와 화면 낭독기가 새 내용부터 읽게 한다.
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (!content.current?.contains(document.activeElement)) content.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="shell">
      <a className="skip-link" href="#content">본문으로 건너뛰기</a>
      <AnnouncementBar />
      <Header />
      <SectionTabs />
      <div id="content" ref={content} className="shell-content" tabIndex={-1}>
        <ErrorBoundary key={`${round}${pathname}`}>
          <Suspense fallback={<main className="page"><PageSkeleton rows={4} variant="cards" label="화면을 불러오는 중이에요" /></main>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </div>
      <Footer />
      <Dock />
      <AllMenu />
      <WakeNotice />
    </div>
  );
}
