import type { EconEvent } from "../../api/econCalendar";
import type { EconReminderControl } from "../../hooks/useEconReminders";
import { eventName } from "../../lib/econCalendar";
import Icon from "../Icon";

/** 전날 알림을 켜고 끄는 단추. 걸 수 없는 일정에는 그리지 않는다. */
export default function RemindButton({ event, reminders, small = false }: { event: EconEvent; reminders: EconReminderControl; small?: boolean }) {
  if (!reminders.offers(event)) return null;
  const on = reminders.isOn(event);
  return (
    <button
      type="button"
      className={`btn btn-secondary ec-remind${small ? " btn-small" : ""}`}
      aria-pressed={on}
      aria-label={`${eventName(event)} 전날 알림`}
      aria-disabled={reminders.busy}
      onClick={() => reminders.toggle(event)}
    >
      <Icon name={on ? "check" : "bell"} size={16} />전날 알림
    </button>
  );
}
