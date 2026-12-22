import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import AdminTabs from "../AdminTabs";
import PageHead from "../ui/PageHead";

/** 관리자 화면 셋의 입구. 관리자가 아니면 자료를 부르지 않고 이유만 알린다. 실제 권한은 서버가 따로 확인한다. */
export default function AdminOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <><AdminTabs />{children}</>;
  return (
    <main className="page">
      <PageHead title="관리자 화면" />
      <div className="empty">
        <p>관리자 계정으로 로그인해야 볼 수 있어요. 관리자는 서버 설정 <code>FINMATE_ADMIN_EMAIL</code>에 적은 계정이에요.</p>
        <Link className="btn btn-secondary" to="/">홈으로 가기</Link>
      </div>
    </main>
  );
}
