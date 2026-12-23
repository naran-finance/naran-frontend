import { useEffect, useState } from "react";
import { request, type ChatChannel, type CommunityChatDto } from "../../api/client";

const EVERY_MS = 3500;

interface ChatPage {
  items: CommunityChatDto[];
  hasMore: boolean;
  nextBefore: string | null;
  nextBeforeId: string | null;
}

interface Stream {
  room: ChatChannel;
  items: CommunityChatDto[];
  /** 더 앞의 대화를 이어 받을 자리. 없으면 처음까지 다 본 것이다. */
  older: { before: string; beforeId: string } | null;
}

const olderThan = (page: ChatPage) => (page.hasMore && page.nextBefore && page.nextBeforeId ? { before: page.nextBefore, beforeId: page.nextBeforeId } : null);

/**
 * 서버는 최근 대화 한 묶음을 통째로 준다. 그 구간은 새것으로 바꿔 지운 글도 사라지게 하고, 앞서 불러온 더 이전 대화만 남긴다.
 * 오래 멈춘 사이 묶음이 이어지지 않을 만큼 밀렸거나 한 묶음에 전부 들어오면 새 묶음만 쓴다.
 */
function merge(before: Stream | null, room: ChatChannel, page: ChatPage): Stream {
  const at = page.hasMore && before?.room === room ? before.items.findIndex(item => item.id === page.items[0]?.id) : -1;
  return before && at > 0
    ? { room, items: [...before.items.slice(0, at), ...page.items], older: before.older }
    : { room, items: page.items, older: olderThan(page) };
}

/** 대화방 하나. 새 글을 일정한 간격으로 받아 이어 붙여야 해서 한 번 읽고 마는 useLoad 대신 따로 둔다. */
export function useChat(room: ChatChannel) {
  const [stream, setStream] = useState<Stream | null>(null);
  const [lost, setLost] = useState<ChatChannel | null>(null);
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    let waiting = false;
    const pull = async () => {
      if (waiting) return;
      waiting = true;
      try {
        const page = await request<ChatPage>(`/community/chat?channel=${room}`);
        if (alive) {
          setStream(before => merge(before, room, page));
          setLost(null);
        }
      } catch {
        if (alive) setLost(room);
      } finally {
        waiting = false;
      }
    };
    void pull();
    const timer = paused ? undefined : window.setInterval(() => { if (document.visibilityState === "visible") void pull(); }, EVERY_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [room, paused, round]);

  const mine = stream?.room === room ? stream : null;

  async function loadOlder() {
    if (!mine?.older) return;
    const page = await request<ChatPage>(`/community/chat?${new URLSearchParams({ channel: room, ...mine.older })}`);
    setStream(now => (now?.room === room ? { room, items: [...page.items, ...now.items], older: olderThan(page) } : now));
  }

  return {
    items: mine?.items ?? null,
    /** 마지막으로 받으려다 실패했는지. 멈추지 않았으면 다음 차례에 저절로 다시 받는다. */
    lost: lost === room,
    paused,
    setPaused,
    refresh: () => setRound(value => value + 1),
    /** 차단한 사람의 지난 대화까지 사라지게 처음부터 다시 받는다. */
    restart: () => { setStream(null); setRound(value => value + 1); },
    /** 지웠거나 신고한 대화를 바로 걷어 낸다. 더 이전 대화에 있던 글은 새로 받는 묶음에 들어 있지 않다. */
    forget: (id: string) => setStream(now => now && { ...now, items: now.items.filter(item => item.id !== id) }),
    hasOlder: mine !== null && mine.older !== null,
    loadOlder,
  };
}
