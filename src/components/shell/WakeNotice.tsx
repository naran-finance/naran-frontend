import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { slowReads } from "../../lib/slowReads";
import Notice from "../ui/Notice";

export const WakeMessage = () => <Notice>서버를 깨우고 있어요. 처음에는 20초쯤 걸릴 수 있어요.</Notice>;

/** 답이 늦어지는 동안 화면 아래에 띄운다. 화면 낭독기가 새로 들어온 말을 읽도록 자리는 늘 둔다. */
export default function WakeNotice() {
  const slow = useSyncExternalStore(slowReads.subscribe, slowReads.isSlow, () => false);
  // 계정 알림과 같은 자리를 쓴다. 단추가 있는 계정 알림을 가리지 않는다. 로그인 화면은 로그인 안내를 입력 칸 위에 보여 주므로 자리가 비어 있다.
  const { notice } = useAuth();
  const { pathname } = useLocation();
  const taken = notice !== null && !(notice.signIn && pathname === "/login");
  return <div className="page-notice" aria-live="polite">{slow && !taken && <WakeMessage />}</div>;
}
