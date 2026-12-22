import { useAuth } from "../context/AuthContext";
import Notice from "./ui/Notice";

/** 로그인 직후 비회원 기록을 옮긴 결과. 닫을 때까지 남긴다. */
export default function GuestSyncNotice() {
  const { guestSyncNotice, dismissGuestSyncNotice } = useAuth();
  if (!guestSyncNotice) return null;
  const tone = guestSyncNotice.includes("옮기지 못했어요") ? "danger"
    : /남겨 두었어요|옮기지 않았어요|새로 더한 것은 없어요/.test(guestSyncNotice) ? "warn" : "good";

  return (
    <div className="page-notice">
      <Notice tone={tone} action={<button type="button" className="btn btn-secondary btn-small" onClick={dismissGuestSyncNotice}>닫기</button>}>
        {guestSyncNotice}
      </Notice>
    </div>
  );
}
