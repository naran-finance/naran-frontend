import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatReturnPath } from "../lib/safeRedirect";
import { PageSkeleton } from "./Skeleton";

/** 로그인이 필요한 화면. 로그인 후 원래 가려던 주소로 돌아올 수 있게 현재 위치를 넘긴다. */
export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, checkingSession } = useAuth();
  const location = useLocation();
  if (checkingSession) return <main className="page"><PageSkeleton label="로그인을 확인하는 중이에요" /></main>;
  // 로그아웃은 홈으로 옮기며 끝낸다. 주소는 곧바로 바뀌지만 화면은 조금 늦게 바뀌고, 로그아웃이 그 사이에 끝나기도 한다.
  // 이미 다른 주소로 떠나는 중이면 로그인 화면으로 덮지 않고 옮겨 가기를 기다린다.
  if (!isAuthenticated && window.location.pathname !== location.pathname) return <main className="page"><PageSkeleton label="화면을 옮기는 중이에요" /></main>;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: formatReturnPath(location, "/start") }} />;
  return <>{children}</>;
}
