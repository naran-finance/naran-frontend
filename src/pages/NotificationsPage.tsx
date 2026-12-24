import { Link } from "react-router-dom";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import PageHead from "../components/ui/PageHead";
import { notificationApi, type NotificationItem } from "../api/notifications";
import { useLoad } from "../hooks/useLoad";
import { setUnread } from "../hooks/useUnread";
import { whenLabel } from "../lib/day";
import "../styles/notifications.css";

const KINDS: Record<NotificationItem["kind"], string> = {
  COMMENT: "커뮤니티",
  FEEDBACK_REPLY: "의견 보내기",
  MODERATION: "운영 안내",
  ECON_EVENT: "경제 일정",
};

/** 목록을 열면 읽은 것으로 바꾼다. 새로 온 것이 무엇인지는 이번에 연 화면에서만 표시한다. */
async function openInbox() {
  const inbox = await notificationApi.inbox();
  const fresh = inbox.items.filter(item => !item.read).map(item => item.id);
  if (inbox.unread === 0) {
    setUnread(0);
  } else {
    // 목록에 다 담기지 않을 만큼 밀렸으면 한꺼번에 읽은 것으로 바꾼다.
    notificationApi.read(inbox.unread > fresh.length ? [] : fresh)
      .then(result => setUnread(result.unread), () => { /* 다음에 열 때 다시 바꾼다 */ });
  }
  return inbox.items;
}

export default function NotificationsPage() {
  const { data: items, failed, reload } = useLoad("notifications", openInbox);
  return (
    <main className="page">
      <PageHead title="알림" lead="내 글에 달린 댓글, 보낸 의견의 답, 운영 안내, 고른 경제 일정의 전날 알림이 여기에 모여요. 90일이 지나면 지워져요." />
      {failed && <LoadError message="알림을 불러오지 못했어요." onRetry={reload} />}
      {!failed && !items && <PageSkeleton rows={4} label="알림을 불러오는 중이에요" />}
      {items?.length === 0 && (
        <EmptyState pose="hello" title="아직 받은 알림이 없어요">댓글이 달리거나 보낸 의견에 답이 오거나, 고른 경제 일정이 하루 앞으로 다가오면 여기에 모여요.</EmptyState>
      )}
      {items && items.length > 0 && <ul className="nt-list">{items.map(item => <Row key={item.id} item={item} />)}</ul>}
    </main>
  );
}

function Row({ item }: { item: NotificationItem }) {
  const content = (
    <>
      <span className="nt-meta">{!item.read && <b>새 알림</b>}{KINDS[item.kind]}<time dateTime={item.createdAt}>{whenLabel(item.createdAt)}</time></span>
      <strong>{item.title}</strong>
      {item.body && <span className="nt-body">{item.body}</span>}
    </>
  );
  return (
    <li>
      {item.linkPath ? <Link className="nt-row" to={item.linkPath}>{content}</Link> : <div className="nt-row">{content}</div>}
    </li>
  );
}
