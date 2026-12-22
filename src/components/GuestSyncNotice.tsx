import { useAuth } from "../context/AuthContext";

/** 로그인 직후 비회원 기록을 옮긴 결과. 닫을 때까지 남긴다. */
export default function GuestSyncNotice() {
  const { guestSyncNotice, dismissGuestSyncNotice } = useAuth();
  if (!guestSyncNotice) return null;
  return (
    <div className="home-notice" role="status">
      {guestSyncNotice}{" "}
      <button type="button" className="btn btn-secondary btn-small" onClick={dismissGuestSyncNotice}>닫기</button>
    </div>
  );
}
