import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { progressApi, type GoalFocus, type ProgressSummary } from "../api/progress";
import AcornToast, { type AcornGain } from "../components/progress/AcornToast";
import CelebrationHost from "../components/progress/CelebrationHost";
import { notifyActivity, onActivity } from "../lib/activity";
import {
  celebrationsOf, diffProgress, isSolvingPath, mergeCelebrations, NO_CHANGE, type Celebration, type ProgressDelta,
} from "../lib/progress";
import { useAuth } from "./AuthContext";

interface ProgressContextValue {
  /** 회원의 진도 요약. 비회원이거나 아직 받지 못했으면 null */
  summary: ProgressSummary | null;
  /** 회원인데 아직 한 번도 받지 못해 기다리는 중인지 */
  loading: boolean;
  /** 받지 못했는지. 진도가 없어도 화면의 나머지는 쓸 수 있어야 한다 */
  failed: boolean;
  /** 요약을 다시 받고 앞 값과 달라진 것을 돌려준다. 비회원이거나 받지 못했으면 null. 알림은 띄우지 않는다. */
  refresh: () => Promise<ProgressDelta | null>;
  /** 목표를 저장한다. 서버가 돌려준 요약을 바로 쓰고 달라진 것을 돌려준다. 실패하면 던진다. */
  saveGoal: (goal: { weeklyDays: number; focus: GoalFocus }) => Promise<ProgressDelta>;
  /** 화면에 보여 준 새 배지를 봤다고 적는다. */
  markBadgesSeen: (codes: string[]) => void;
  /** 축하 창을 미룬다. 돌려받은 함수를 부르면 미뤄 둔 것을 차례로 띄운다. */
  holdCelebrations: () => () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

interface Held {
  owner: string;
  summary: ProgressSummary | null;
  failed: boolean;
}

/**
 * 회원의 진도 요약을 들고 있다가 학습 활동이 끝났다는 신호(lib/activity)가 오면 다시 받는다.
 * 앞 값과 견줘 얻은 도토리는 화면 아래 한 줄로, 레벨 오름과 새 배지 같은 것은 축하 창으로 보여 준다.
 * 점수는 서버가 정한다. 여기서는 두 요약의 차이만 본다.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const userId = useAuth().user?.id ?? null;
  const [held, setHeld] = useState<Held | null>(null);
  // 알림과 축하에는 누구의 것인지 함께 적어 둔다. 로그인한 사람이 바뀌면 앞사람의 것은 그리지 않는다.
  const [gain, setGain] = useState<(AcornGain & { owner: string }) | null>(null);
  const [queue, setQueue] = useState<{ owner: string; items: Celebration[] }>({ owner: "", items: [] });
  const [holds, setHolds] = useState(0);

  const owner = useRef<string | null>(null);
  /** 가장 최근에 받은 요약. 다음 요약과 견주는 기준이다. */
  const latest = useRef<ProgressSummary | null>(null);
  /** 이번에 보여 준 배지. 봤다고 적는 요청이 실패해 서버가 다시 보내도 또 알리지 않는다. */
  const shown = useRef(new Set<string>());
  /** 이보다 먼저 보낸 조회의 응답은 버린다. 목표를 저장한 뒤에 그 전의 요약이 늦게 도착해 덮어쓰지 않게 한다. */
  const barrier = useRef(0);
  const inflight = useRef<Promise<ProgressDelta | null> | null>(null);
  const queued = useRef<Promise<ProgressDelta | null> | null>(null);
  // 문제를 푸는 화면에서는 축하 창을 미룬다. 화면이 직접 미루거나(holdCelebrations) 주소로 가린다.
  const { pathname } = useLocation();
  const paused = holds > 0 || isSolvingPath(pathname);
  const holding = useRef(false);
  useEffect(() => { holding.current = paused; }, [paused]);

  const refresh = useCallback(function fetchSummary(): Promise<ProgressDelta | null> {
    const id = owner.current;
    if (!id) return Promise.resolve(null);
    if (inflight.current) {
      // 받는 중인 응답에는 방금 끝난 활동이 빠져 있을 수 있다. 끝나면 한 번 더 받는다.
      queued.current ??= inflight.current.then(() => {
        queued.current = null;
        return fetchSummary();
      });
      return queued.current;
    }
    const startedAt = performance.now();
    const run: Promise<ProgressDelta | null> = progressApi.summary().then(
      after => {
        if (owner.current !== id || startedAt < barrier.current) return null;
        const delta = diffProgress(latest.current, after, shown.current);
        latest.current = after;
        setHeld({ owner: id, summary: after, failed: false });
        return delta;
      },
      () => {
        if (owner.current === id) setHeld(before => (before?.owner === id && before.summary ? before : { owner: id, summary: null, failed: true }));
        return null;
      },
    ).finally(() => {
      if (inflight.current === run) inflight.current = null;
    });
    inflight.current = run;
    return run;
  }, []);

  // 로그인한 사람이 바뀌면 앞사람의 것을 모두 버리고 새로 받는다. 비회원은 부르지 않는다.
  useEffect(() => {
    owner.current = userId;
    latest.current = null;
    shown.current = new Set();
    barrier.current = performance.now();
    inflight.current = null;
    queued.current = null;
    if (userId) void refresh();
  }, [userId, refresh]);

  const announce = useCallback((delta: ProgressDelta) => {
    const id = owner.current;
    const after = latest.current;
    if (!id || !after) return;
    if (delta.points > 0) {
      setGain(before => {
        const showing = before?.owner === id ? before : null;
        return { owner: id, amount: (showing?.amount ?? 0) + delta.points, turn: (showing?.turn ?? 0) + 1 };
      });
    }
    const list = celebrationsOf(delta, after);
    if (list.length > 0) {
      setQueue(before => {
        const waiting = before.owner === id ? before.items : [];
        return { owner: id, items: mergeCelebrations(waiting, list, !holding.current && waiting.length > 0) };
      });
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    return onActivity(kind => {
      // 목표 저장은 응답으로 받은 요약을 이미 반영했고, 무엇을 얻었는지는 저장한 화면이 직접 보여 준다.
      if (kind === "goal") return;
      void refresh().then(delta => { if (delta) announce(delta); });
    });
  }, [userId, refresh, announce]);

  const saveGoal = useCallback(async (goal: { weeklyDays: number; focus: GoalFocus }) => {
    const id = owner.current;
    const after = await progressApi.saveGoal(goal);
    if (!id || owner.current !== id) return NO_CHANGE;
    barrier.current = performance.now();
    const delta = diffProgress(latest.current, after, shown.current);
    latest.current = after;
    setHeld({ owner: id, summary: after, failed: false });
    notifyActivity("goal");
    return delta;
  }, []);

  const markBadgesSeen = useCallback((codes: string[]) => {
    const fresh = codes.filter(code => !shown.current.has(code));
    if (fresh.length === 0) return;
    fresh.forEach(code => shown.current.add(code));
    const id = owner.current;
    const before = latest.current;
    if (id && before) {
      const left = before.badges.fresh.filter(badge => !shown.current.has(badge.code));
      latest.current = { ...before, badges: { ...before.badges, fresh: left } };
      setHeld({ owner: id, summary: latest.current, failed: false });
    }
    // 적지 못하면 다음에 열었을 때 새 배지로 한 번 더 보일 뿐이다.
    progressApi.seen(fresh).catch(() => undefined);
  }, []);

  const holdCelebrations = useCallback(() => {
    let released = false;
    setHolds(count => count + 1);
    return () => {
      if (released) return;
      released = true;
      setHolds(count => Math.max(0, count - 1));
    };
  }, []);

  const closeCelebration = useCallback((item: Celebration) => {
    markBadgesSeen(item.badges.map(badge => badge.code));
    setQueue(before => (before.items[0] === item ? { ...before, items: before.items.slice(1) } : before));
  }, [markBadgesSeen]);

  const clearGain = useCallback(() => setGain(null), []);

  const mine = held !== null && held.owner === userId ? held : null;
  const shownGain = gain !== null && gain.owner === userId ? gain : null;
  const next = !paused && queue.owner === userId ? queue.items[0] ?? null : null;
  const value = useMemo<ProgressContextValue>(() => ({
    summary: mine?.summary ?? null,
    loading: userId !== null && mine === null,
    failed: mine?.failed ?? false,
    refresh,
    saveGoal,
    markBadgesSeen,
    holdCelebrations,
  }), [mine, userId, refresh, saveGoal, markBadgesSeen, holdCelebrations]);

  return (
    <ProgressContext.Provider value={value}>
      {children}
      {userId && <AcornToast gain={shownGain} onDone={clearGain} />}
      {userId && <CelebrationHost item={next} summary={value.summary} onClose={closeCelebration} />}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress는 ProgressProvider 안에서만 쓸 수 있습니다.");
  return context;
}
