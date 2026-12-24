import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, type ChatChannel, type CommunityChatDto } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { clockLabel, dayLabel, dayOf } from "../../lib/day";
import Icon from "../Icon";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import Composer from "./Composer";
import Entry from "./Entry";
import { ROOMS, goneText, type Gone } from "./community";
import { useChat } from "./useChat";

/** 새 글이 저절로 올라오는 대화방. 읽는 동안 멈춰 둘 수 있다. */
export default function ChatRoom({ room, onRoom, notify }: { room: ChatChannel; onRoom: (room: ChatChannel) => void; notify: (text: string) => void }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const chat = useChat(room);
  /** 내가 보낸 글은 어디를 보고 있었든 맨 아래로 내려가 보여 준다. */
  const [sent, setSent] = useState(0);
  const remove = (id: string) => { chat.forget(id); chat.refresh(); };

  return (
    <div className="cm-chat">
      <div className="toolbar">
        <Segmented label="대화방 고르기" options={ROOMS} value={room} onChange={onRoom} />
        <button type="button" className="btn btn-secondary btn-small" onClick={() => chat.setPaused(!chat.paused)}>
          <Icon name={chat.paused ? "play" : "pause"} size={16} />{chat.paused ? "새 글 받기" : "잠시 멈추기"}
        </button>
        <p className="cm-count" role="status">{chat.paused ? "새 글 받기를 멈췄어요." : chat.lost ? "" : "새 글이 저절로 올라와요."}</p>
      </div>

      {chat.items === null ? (
        chat.lost ? <LoadError message="대화를 불러오지 못했어요." onRetry={chat.refresh} /> : <PageSkeleton rows={5} label="대화를 불러오는 중이에요" />
      ) : (
        <Stream
          key={room}
          items={chat.items}
          sent={sent}
          hasOlder={chat.hasOlder}
          loadOlder={chat.loadOlder}
          onDeleted={remove}
          onGone={(id, how) => {
            if (how === "reported") remove(id);
            else chat.restart();
            notify(goneText("메시지를", how));
          }}
        />
      )}
      {chat.items !== null && chat.lost && <LoadError message="새 글을 받지 못하고 있어요." onRetry={chat.refresh} />}

      {user ? (
        <Composer
          label="메시지"
          placeholder="메시지를 적어 주세요"
          maxLength={600}
          oneLine
          submitLabel="보내기"
          onSend={async message => {
            await api.postCommunityChat({ channel: room, ...message });
            setSent(count => count + 1);
            chat.refresh();
          }}
        />
      ) : (
        <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인</Link>}>
          로그인하면 대화에 참여하고 반응을 남길 수 있어요.
        </Notice>
      )}
    </div>
  );
}

const NEAR_END = 60;

function Stream({ items, sent, hasOlder, loadOlder, onDeleted, onGone }: {
  items: CommunityChatDto[];
  sent: number;
  hasOlder: boolean;
  loadOlder: () => Promise<void>;
  onDeleted: (id: string) => void;
  onGone: (id: string, how: Gone) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef({ atEnd: true, first: "", last: "", height: 0, sent });
  const [behind, setBehind] = useState(false);
  const { busy, error, run } = useAction();

  // 맨 아래를 보던 사람은 새 글을 따라가고, 위를 읽던 사람은 보던 자리에 둔다.
  // 새 글 없이 반응 수만 바뀐 때는 움직이지 않는다. 스티커를 고르는 사이 자리가 밀리지 않게 하려는 것이다.
  useLayoutEffect(() => {
    const pane = box.current;
    if (!pane) return;
    const before = seen.current;
    const first = items[0]?.id ?? "";
    const last = items.at(-1)?.id ?? "";
    const arrived = before.last !== last;
    const follow = before.sent !== sent || (arrived && before.atEnd);
    if (follow) pane.scrollTop = pane.scrollHeight;
    else if (before.first !== first) pane.scrollTop += pane.scrollHeight - before.height;
    else if (arrived) setBehind(true);
    seen.current = { atEnd: follow || before.atEnd, first, last, height: pane.scrollHeight, sent };
  }, [items, sent]);

  function onScroll() {
    const pane = box.current;
    if (!pane) return;
    seen.current.atEnd = pane.scrollHeight - pane.scrollTop - pane.clientHeight < NEAR_END;
    if (seen.current.atEnd) setBehind(false);
  }

  if (items.length === 0) return <div className="empty"><p>아직 대화가 없어요. 오늘 배운 것이나 궁금한 점으로 먼저 말을 걸어 보세요.</p></div>;
  return (
    <div className="cm-stream-wrap">
      <div ref={box} className="cm-stream" role="log" aria-label="대화" tabIndex={0} onScroll={onScroll}>
        {hasOlder && <button type="button" className="btn btn-secondary btn-small cm-older" disabled={busy} onClick={() => void run(loadOlder)}>{busy ? "불러오는 중" : "이전 대화 더 보기"}</button>}
        {error && <p className="error-text" role="alert">{error}</p>}
        <ul className="cm-entries">
          {items.map((item, index) => {
            const day = dayOf(item.createdAt);
            return (
              <Fragment key={item.id}>
                {(index === 0 || dayOf(items[index - 1].createdAt) !== day) && <li className="cm-day">{dayLabel(day, true)}</li>}
                <Entry
                  kind="CHAT"
                  item={item}
                  time={clockLabel(item.createdAt)}
                  onDelete={async () => { await api.deleteCommunityChat(item.id); onDeleted(item.id); }}
                  onGone={how => onGone(item.id, how)}
                />
              </Fragment>
            );
          })}
        </ul>
      </div>
      {behind && (
        <button type="button" className="btn btn-secondary btn-small cm-newer" onClick={() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }}>
          <Icon name="down" size={16} />새 글 보기
        </button>
      )}
    </div>
  );
}
