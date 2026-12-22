import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import "../styles/oauth-auth.css";

/** 로그인 직후 비회원 기록을 옮긴 결과. 닫을 때까지 남긴다. */
export default function GuestSyncNotice() {
  const { guestSyncNotice, dismissGuestSyncNotice } = useAuth();
  if (!guestSyncNotice) return null;

  const isError = guestSyncNotice.includes("옮기지 못했어요");
  const isWarn = !isError && (
    guestSyncNotice.includes("남겨 두었어요")
    || guestSyncNotice.includes("옮기지 않았어요")
    || guestSyncNotice.includes("새로 더한 것은 없어요")
  );
  const tone = isError ? "error" : isWarn ? "warn" : "success";
  const badgeText = isError ? "기록 옮기기 실패" : isWarn ? "기록 확인 안내" : "기록 옮기기 완료";

  return (
    <div className="guest-sync-banner-wrap">
      <div className={`guest-sync-banner is-${tone}`} role={isError ? "alert" : "status"}>
        <div className="guest-sync-banner-main">
          <span className="guest-sync-banner-icon">
            <Icon name={isError || isWarn ? "alert" : "check"} size={16} />
          </span>
          <span className={`oauth-badge ${isError ? "is-danger" : isWarn ? "is-warn" : "is-good"}`}>
            {badgeText}
          </span>
          <p className="guest-sync-banner-text">{guestSyncNotice}</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-small guest-sync-banner-close"
          onClick={dismissGuestSyncNotice}
        >
          닫기
        </button>
      </div>
    </div>
  );
}
