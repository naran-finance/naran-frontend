import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { notificationApi } from "../api/notifications";
import { useAuth } from "../context/AuthContext";

const CHECK_EVERY_MS = 60_000;

let unread = 0;
let checkedAt = 0;
let owner: string | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export function setUnread(count: number) {
  unread = count;
  checkedAt = Date.now();
  listeners.forEach(listener => listener());
}

/** 안 읽은 알림 수. 화면을 옮기거나 이 탭으로 돌아왔을 때 다시 세되 1분에 한 번만 묻는다. */
export function useUnread(): number {
  const userId = useAuth().user?.id ?? null;
  const { pathname } = useLocation();
  const count = useSyncExternalStore(subscribe, () => unread);

  useEffect(() => {
    if (owner !== userId) {
      owner = userId;
      setUnread(0);
      checkedAt = 0;
    }
    if (!userId) return;
    const check = () => {
      if (document.visibilityState !== "visible" || Date.now() - checkedAt < CHECK_EVERY_MS) return;
      checkedAt = Date.now();
      notificationApi.unread().then(
        result => { if (owner === userId) setUnread(result.unread); },
        () => { /* 다음 차례에 다시 묻는다 */ },
      );
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [userId, pathname]);

  return userId ? count : 0;
}
