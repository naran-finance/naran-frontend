import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useUnread } from "../../hooks/useUnread";
import Icon from "../Icon";

export default function NotificationBell() {
  const { user } = useAuth();
  const unread = useUnread();
  if (!user) return null;
  return (
    <Link className="gnb-icon gnb-bell" to="/notifications" title="알림" aria-label={unread > 0 ? `알림, 새 알림 ${unread}개` : "알림"}>
      <Icon name="bell" size={20} />
      {unread > 0 && <span aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}
