import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { securityApi } from "../../api/security";
import type { Permission } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";
import AdminTabs from "../AdminTabs";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import PageHead from "../ui/PageHead";

/**
 * 운영 화면의 입구. 권한이 없거나 2단계 인증을 켜지 않았으면 자료를 부르지 않고 이유와 할 일을 알린다.
 * 실제 권한은 서버가 요청마다 다시 확인한다.
 */
export default function StaffOnly({ need, children }: { need: Permission; children: ReactNode }) {
  const { user, can } = useAuth();
  const allowed = can(need);
  const { data: security, failed, reload } = useLoad(allowed ? "security" : null, securityApi.status);

  if (!allowed) {
    return (
      <Closed>
        <p>{user?.role === "USER" ? "운영을 맡은 사람만 볼 수 있어요." : "지금 맡은 역할로는 볼 수 없는 화면이에요. 필요하면 관리자에게 역할을 바꿔 달라고 해 주세요."}</p>
        <Link className="btn btn-secondary" to="/">홈으로 가기</Link>
      </Closed>
    );
  }
  if (failed) return <main className="page"><LoadError message="계정 상태를 확인하지 못했어요." onRetry={reload} /></main>;
  if (!security) return <main className="page"><PageSkeleton rows={6} label="계정 상태를 확인하는 중이에요" /></main>;
  if (security.mfaRequired && !security.mfaEnabled) {
    return (
      <Closed>
        <p>
          회원의 정보를 다루는 화면이라 2단계 인증을 켜야 들어갈 수 있어요.
          {!security.mfaAvailable && <> 그런데 서버에 2단계 인증 키가 없어서 지금은 켤 수 없어요. 서버 설정에 <code>FINMATE_MFA_KEY</code>를 넣어 주세요.</>}
        </p>
        {security.mfaAvailable && <Link className="btn btn-primary" to="/settings#security">2단계 인증 켜러 가기</Link>}
      </Closed>
    );
  }
  return <><AdminTabs />{children}</>;
}

function Closed({ children }: { children: ReactNode }) {
  return (
    <main className="page">
      <PageHead title="운영 화면" />
      <div className="empty">{children}</div>
    </main>
  );
}
