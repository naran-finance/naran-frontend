import { useState } from "react";
import { econReminderApi, type EconEvent } from "../api/econCalendar";
import { useAuth } from "../context/AuthContext";
import { remindable } from "../lib/econCalendar";
import { useAction } from "./useAction";
import { useLoad } from "./useLoad";

export interface EconReminderControl {
  /** 전날 알림을 걸 수 있는 일정인지. 비회원이거나 목록을 받지 못했거나 보내는 시각이 지났으면 단추를 두지 않는다. */
  offers: (event: EconEvent) => boolean;
  isOn: (event: EconEvent) => boolean;
  toggle: (event: EconEvent) => void;
  count: number;
  busy: boolean;
  error: string | null;
}

/** 회원이 고른 경제 일정의 전날 알림. 한 화면에서 한 번 부르고 줄마다 나눠 쓴다. */
export function useEconReminders(): EconReminderControl {
  const userId = useAuth().user?.id ?? null;
  const { data } = useLoad(userId && `econ-reminders:${userId}`, econReminderApi.list);
  // 켜고 끈 뒤에는 서버가 돌려준 목록을 쓴다. 다른 회원으로 바뀌면 버린다.
  const [changed, setChanged] = useState<{ userId: string; ids: string[] } | null>(null);
  const [now] = useState(() => Date.now());
  const { busy, error, run } = useAction();
  const ids = userId === null ? null : changed?.userId === userId ? changed.ids : data?.eventIds ?? null;
  const isOn = (event: EconEvent) => ids?.includes(event.id) ?? false;
  return {
    offers: event => ids !== null && remindable(event, now),
    isOn,
    toggle: event => {
      if (userId === null || busy) return;
      void run(async () => {
        const next = isOn(event) ? await econReminderApi.remove(event.id) : await econReminderApi.add(event.id);
        setChanged({ userId, ids: next.eventIds });
      });
    },
    count: ids?.length ?? 0,
    busy,
    error,
  };
}
