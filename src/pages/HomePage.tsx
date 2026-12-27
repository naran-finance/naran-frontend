import { lazy } from "react";
import { useAuth } from "../context/AuthContext";
import Landing from "./home/Landing";

// 처음 온 사람이 받는 첫 화면에 회원 홈의 코드가 실리지 않게 따로 불러온다.
const MemberHome = lazy(() => import("./home/MemberHome"));

/** 회원에게는 오늘 할 일을, 처음 온 사람에게는 서비스 소개와 바로 풀어 볼 문제를 보여 준다. */
export default function HomePage() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <MemberHome /> : <Landing />;
}
